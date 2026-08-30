import React from 'react'

export default function TicketList({ tickets, onSelect, emptyText }) {
  if (!tickets.length) return <p className="empty">{emptyText || 'No tickets yet.'}</p>

  return (
    <div className="ticket-list">
      {tickets.map((t) => (
        <button className="ticket-row" key={t._id} onClick={() => onSelect(t)}>
          <span className="ticket-number">{t.ticketNumber}</span>
          <span className="ticket-body">
            <b>{t.subject}</b>
            <span className="muted">{t.customerName} · {new Date(t.createdAt).toLocaleString()}</span>
          </span>
          <span className="badges">
            {t.priority && <span className={`badge priority-${t.priority.toLowerCase()}`}>{t.priority}</span>}
            <span className={`badge status-${t.status.replace(/\s+/g, '-').toLowerCase()}`}>{t.status}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
