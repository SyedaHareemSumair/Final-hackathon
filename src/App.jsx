import React, { useState } from 'react'
import { useApp } from './context/AppContext.jsx'
import Login from './components/Login.jsx'
import Navbar from './components/Navbar.jsx'
import Dashboard from './components/Dashboard.jsx'
import NewTicketForm from './components/NewTicketForm.jsx'
import TicketList from './components/TicketList.jsx'
import TicketDetail from './components/TicketDetail.jsx'

export default function App() {
  const { user, tickets } = useApp()
  const [selectedId, setSelectedId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  if (!user) return <Login />

  
  const selectedTicket = selectedId ? tickets.find((t) => t._id === selectedId) : null

  return (
    <div className="app">
      <Navbar />
      <main>
        <Dashboard tickets={tickets} />

        <div className="section-header">
          <h2>{user.role === 'customer' ? 'Your tickets' : 'All tickets'}</h2>
          {user.role === 'customer' && (
            <button className="primary" onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close' : '+ New ticket'}
            </button>
          )}
        </div>

        {user.role === 'customer' && showForm && (
          <NewTicketForm onCreated={() => setShowForm(false)} />
        )}

        <TicketList
          tickets={tickets}
          onSelect={(t) => setSelectedId(t._id)}
          emptyText={
            user.role === 'customer'
              ? 'No tickets yet — create one above.'
              : 'No tickets in the system yet.'
          }
        />
      </main>

      {selectedTicket && (
        <TicketDetail ticket={selectedTicket} onClose={() => setSelectedId(null)} />
      )}
    </div>
  )
}
