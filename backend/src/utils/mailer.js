import nodemailer from 'nodemailer'

let transporter = null

function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    })
  }
  return transporter
}


export async function sendNewTicketEmail(ticket) {
  const t = getTransporter()
  const to = process.env.AGENT_EMAIL
  const subject = `[SupportFlow] New ticket ${ticket.ticketNumber}: ${ticket.subject}`
  const body = `
A new ticket needs review.

Ticket: ${ticket.ticketNumber}
From: ${ticket.customerName}
Subject: ${ticket.subject}
Description: ${ticket.description}

AI suggestion:
Category: ${ticket.aiSuggestion?.category || 'N/A'}
Priority: ${ticket.aiSuggestion?.priority || 'N/A'}
Summary: ${ticket.aiSuggestion?.summary || 'N/A'}

Open the dashboard to review and accept: ${process.env.CLIENT_URL}
`.trim()

  if (!t || !to) {
    console.log('[email not configured — simulated send]\n', body)
    return { sent: false, simulated: true }
  }

  try {
    await t.sendMail({ from: process.env.EMAIL_USER, to, subject, text: body })
    return { sent: true }
  } catch (err) {
    console.error('Email send failed:', err.message)
    return { sent: false, error: err.message }
  }
}
