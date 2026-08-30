import React from 'react'

const STATUSES = ['New', 'Assigned', 'In Progress', 'Resolved']

export default function Dashboard({ tickets }) {
  const byStatus = tickets.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1
    return acc
  }, {})

  return (
    <div className="stats-grid">
      <div className="stat-card total">
        <span>{tickets.length}</span>
        <label>Total tickets</label>
      </div>
      {STATUSES.map((s) => (
        <div className="stat-card" key={s}>
          <span>{byStatus[s] || 0}</span>
          <label>{s}</label>
        </div>
      ))}
    </div>
  )
}
