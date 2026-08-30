import React, { useState } from 'react'
import { useApp } from '../context/AppContext.jsx'

export default function NewTicketForm({ onCreated }) {
  const { createTicket } = useApp()
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('idle') // idle | submitting
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !description.trim()) return
    setStatus('submitting')
    setError('')
    try {
      await createTicket(subject.trim(), description.trim())
      setSubject('')
      setDescription('')
      onCreated?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setStatus('idle')
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h3>New ticket</h3>
      <label>Subject</label>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} required />
      <label>Describe the issue</label>
      <textarea
        rows={4}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="e.g. I was charged twice for the same order and need one payment refunded."
        required
      />
      {error && <p className="form-error">{error}</p>}
      <button className="primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Running AI triage…' : 'Submit ticket'}
      </button>
    </form>
  )
}
