import { Router } from 'express'
import Ticket from '../models/Ticket.js'
import { requireAuth, requireAgent } from '../middleware/auth.js'
import { triageTicket } from '../utils/aiTriage.js'
import { sendNewTicketEmail } from '../utils/mailer.js'

export default function ticketRoutes(io) {
  const router = Router()
  router.use(requireAuth)

  router.get('/', async (req, res) => {
    const filter = req.user.role === 'customer' ? { customer: req.user.id } : {}
    const tickets = await Ticket.find(filter).sort({ createdAt: -1 })
    res.json(tickets)
  })

  router.post('/', async (req, res) => {
    try {
      const { subject, description } = req.body
      if (!subject?.trim() || !description?.trim()) {
        return res.status(400).json({ error: 'subject and description are required' })
      }

      const count = await Ticket.countDocuments()
      const ticketNumber = `TCK-${1000 + count + 1}`

      let aiSuggestion = null
      try {
        aiSuggestion = await triageTicket(subject, description)
      } catch {
        aiSuggestion = null
      }

      const ticket = await Ticket.create({
        ticketNumber,
        customer: req.user.id,
        customerName: req.user.name,
        subject: subject.trim(),
        description: description.trim(),
        aiSuggestion,
        status: 'New',
      })

      io.emit('ticket:created', ticket)
      sendNewTicketEmail(ticket).catch((err) => console.error('Email error:', err))

      res.status(201).json(ticket)
    } catch (err) {
      res.status(500).json({ error: 'Could not create ticket', details: err.message })
    }
  })

  router.patch('/:id/assign', requireAgent, async (req, res) => {
    const { category, priority } = req.body
    if (!['Low', 'Medium', 'High'].includes(priority)) {
      return res.status(400).json({ error: 'priority must be Low, Medium, or High' })
    }
    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (ticket.status !== 'New') return res.status(409).json({ error: 'Only a New ticket can be assigned' })

    ticket.category = category
    ticket.priority = priority
    ticket.agent = req.user.id
    ticket.status = 'Assigned'
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  router.patch('/:id/reject', requireAgent, async (req, res) => {
    const { reason } = req.body
    if (!reason?.trim()) return res.status(400).json({ error: 'A rejection reason is required' })

    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (ticket.status !== 'New') return res.status(409).json({ error: 'Only a New ticket can be rejected' })

    ticket.status = 'Rejected'
    ticket.resolutionNote = reason.trim()
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  router.post('/:id/messages', async (req, res) => {
    const { text } = req.body
    if (!text?.trim()) return res.status(400).json({ error: 'Message text is required' })

    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (ticket.status === 'New' || ticket.status === 'Resolved' || ticket.status === 'Rejected') {
      return res.status(409).json({ error: 'This ticket cannot receive messages right now' })
    }
    if (req.user.role === 'customer' && ticket.customer.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You can only message your own tickets' })
    }

    ticket.messages.push({
      sender: req.user.role,
      senderName: req.user.name,
      text: text.trim(),
      time: new Date(),
    })
    if (req.user.role === 'agent' && ticket.status === 'Assigned') ticket.status = 'In Progress'
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  // Resolve requires a note. A resolved ticket can only move via reopen.
  router.patch('/:id/resolve', requireAgent, async (req, res) => {
    const { note } = req.body
    if (!note?.trim()) return res.status(400).json({ error: 'A resolution note is required' })

    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (!['Assigned', 'In Progress'].includes(ticket.status)) {
      return res.status(409).json({ error: 'Only an Assigned or In Progress ticket can be resolved' })
    }

    ticket.status = 'Resolved'
    ticket.resolutionNote = note.trim()
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  router.patch('/:id/reopen', requireAgent, async (req, res) => {
    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (!['Resolved', 'Rejected'].includes(ticket.status)) {
      return res.status(409).json({ error: 'Only a Resolved or Rejected ticket can be reopened' })
    }

    ticket.status = 'Assigned'
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  // Admin/agent can explicitly move an Assigned ticket into In Progress
  // (this used to only happen automatically on reply — now it's also a
  // direct control, same as Approve/Complete/Reject).
  router.patch('/:id/in-progress', requireAgent, async (req, res) => {
    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
    if (ticket.status !== 'Assigned') {
      return res.status(409).json({ error: 'Only an Assigned ticket can be moved to In Progress' })
    }

    ticket.status = 'In Progress'
    await ticket.save()

    io.emit('ticket:updated', ticket)
    res.json(ticket)
  })

  // Customer cancels/withdraws their own complaint. This actually deletes
  // it, so it disappears from the admin's list too (via the socket event),
  // not just from the customer's own view.
  router.delete('/:id', async (req, res) => {
    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

    if (req.user.role === 'customer') {
      if (ticket.customer.toString() !== req.user.id) {
        return res.status(403).json({ error: 'You can only cancel your own complaints' })
      }
      if (ticket.status === 'Resolved') {
        return res.status(409).json({ error: 'A resolved ticket cannot be cancelled' })
      }
    }

    await ticket.deleteOne()
    io.emit('ticket:deleted', { id: req.params.id })
    res.json({ deleted: true, id: req.params.id })
  })

  return router
}
