import React, { useState } from 'react'
import { useApp } from '../context/AppContext.jsx'

const CATEGORIES = ['Billing', 'Technical', 'Account', 'General']
const PRIORITIES = ['High', 'Medium', 'Low']
const FLOW_STEPS = ['New', 'Assigned', 'In Progress', 'Resolved']

function StatusTracker({ status }) {
  if (status === 'Rejected') {
    return (
      <div className="tracker rejected">
        <span className="tracker-dot" /> This ticket was <b>reviewed and rejected</b> — it will not proceed further.
      </div>
    )
  }
  const currentIndex = FLOW_STEPS.indexOf(status)
  return (
    <div className="tracker">
      {FLOW_STEPS.map((step, i) => (
        <div className={`tracker-step ${i <= currentIndex ? 'done' : ''} ${i === currentIndex ? 'current' : ''}`} key={step}>
          <span className="tracker-dot" />
          <span>{step}</span>
        </div>
      ))}
    </div>
  )
}

export default function TicketDetail({ ticket, onClose }) {
  const { user, assignTicket, setInProgress, rejectTicket, sendMessage, resolveTicket, reopenTicket, deleteTicket } = useApp()
  const isAgent = user.role === 'agent'
  const isOwner = !isAgent

  const [category, setCategory] = useState(ticket.category || ticket.aiSuggestion?.category || 'General')
  const [priority, setPriority] = useState(ticket.priority || ticket.aiSuggestion?.priority || 'Medium')
  const [reply, setReply] = useState('')
  const [resolutionNote, setResolutionNote] = useState(ticket.resolutionNote || '')
  const [rejectReason, setRejectReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmReview = () => run(() => assignTicket(ticket._id, category, priority))
  const doInProgress = () => run(() => setInProgress(ticket._id))
  const doReject = () => rejectReason.trim() && run(() => rejectTicket(ticket._id, rejectReason.trim()))
  const doSendReply = () => reply.trim() && run(async () => { await sendMessage(ticket._id, reply.trim()); setReply('') })
  const doSatisfied = () => run(() => sendMessage(ticket._id, "I'm satisfied with this solution, thank you!"))
  const doResolve = () => resolutionNote.trim() && run(() => resolveTicket(ticket._id, resolutionNote.trim()))
  const doReopen = () => run(() => reopenTicket(ticket._id))
  const doCancel = () => {
    if (!window.confirm('Cancel this complaint? This cannot be undone.')) return
    run(async () => { await deleteTicket(ticket._id); onClose() })
  }

  const canReply = ticket.status !== 'New' && ticket.status !== 'Resolved' && ticket.status !== 'Rejected'
  const canResolve = isAgent && (ticket.status === 'Assigned' || ticket.status === 'In Progress')
  const canCancel = isOwner && ['New', 'Assigned', 'In Progress'].includes(ticket.status)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose} aria-label="Close">×</button>

        <span className="ticket-number large">{ticket.ticketNumber}</span>
        <h2>{ticket.subject}</h2>
        <p className="muted">From {ticket.customerName} · {new Date(ticket.createdAt).toLocaleString()}</p>
        <p className="description">{ticket.description}</p>

        <StatusTracker status={ticket.status} />

        {error && <p className="form-error">{error}</p>}

        {ticket.aiSuggestion ? (
          <div className="ai-box">
            <b>AI triage suggestion</b>
            <p>Category: {ticket.aiSuggestion.category} · Priority: {ticket.aiSuggestion.priority}</p>
            <p className="muted">{ticket.aiSuggestion.summary}</p>
          </div>
        ) : (
          <div className="ai-box failed">
            <b>AI triage unavailable</b>
            <p className="muted">The AI service didn't respond in time — please triage this ticket manually.</p>
          </div>
        )}

        {isAgent && ticket.status === 'New' && (
          <div className="review-box">
            <h4>Review before assigning</h4>
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <label>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
            <button className="primary" onClick={confirmReview} disabled={busy}>Confirm & assign to me</button>

            <label>Or reject this ticket (spam / invalid / duplicate)</label>
            <textarea
              rows={2}
              placeholder="Reason for rejection…"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <button className="danger" onClick={doReject} disabled={busy || !rejectReason.trim()}>Reject ticket</button>
          </div>
        )}

        {ticket.status !== 'New' && ticket.status !== 'Rejected' && (
          <p className="finalized">
            <b>Category:</b> {ticket.category} &nbsp;·&nbsp; <b>Priority:</b> {ticket.priority} &nbsp;·&nbsp; <b>Status:</b> {ticket.status}
          </p>
        )}

        {isAgent && ticket.status === 'Assigned' && (
          <button className="ghost" onClick={doInProgress} disabled={busy}>Move to In Progress</button>
        )}

        {ticket.status === 'Rejected' && (
          <div className="resolve-box">
            <p><b>Rejection reason:</b> {ticket.resolutionNote}</p>
            {isAgent && <button className="ghost" onClick={doReopen} disabled={busy}>Reopen ticket</button>}
          </div>
        )}

        {ticket.messages.length > 0 && (
          <div className="messages">
            {ticket.messages.map((m, i) => (
              <div key={i} className={`message ${m.sender}`}>
                <div className="message-meta"><b>{m.senderName}</b> <span className="muted">{new Date(m.time).toLocaleTimeString()}</span></div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
        )}

        {canReply && (
          <div className="reply-box">
            <textarea
              rows={2}
              placeholder="Write a reply…"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
            <button onClick={doSendReply} disabled={busy}>Send</button>
          </div>
        )}

        {isOwner && canReply && (
          <div className="satisfied-row">
            <button className="ghost" onClick={doSatisfied} disabled={busy}>🙂 I'm satisfied</button>
          </div>
        )}

        {canCancel && (
          <div className="cancel-row">
            <button className="danger" onClick={doCancel} disabled={busy}>Cancel my complaint</button>
          </div>
        )}

        {canResolve && (
          <div className="resolve-box">
            <label>Resolution note (required to resolve)</label>
            <textarea rows={2} value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} />
            <button className="primary" onClick={doResolve} disabled={busy || !resolutionNote.trim()}>Mark resolved</button>
          </div>
        )}

        {ticket.status === 'Resolved' && (
          <div className="resolve-box">
            <p><b>Resolution:</b> {ticket.resolutionNote}</p>
            {isAgent && <button className="ghost" onClick={doReopen} disabled={busy}>Reopen ticket</button>}
          </div>
        )}
      </div>
    </div>
  )
}
