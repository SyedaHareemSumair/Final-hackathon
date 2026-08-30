import React from 'react'
import { useApp } from '../context/AppContext.jsx'

export default function Navbar() {
  const { user, logout } = useApp()
  return (
    <header className="navbar">
      <div className="brand">
        <span className="stub-tab small" aria-hidden="true">SF</span>
        SupportFlow
      </div>
      <nav className="nav-links">
        <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Dashboard</a>
        <a href="mailto:support@supportflow.dev">Help Center</a>
        <a href="https://github.com" target="_blank" rel="noreferrer">Docs</a>
      </nav>
      <div className="user-info">
        <span>{user.name} · <b>{user.role === 'agent' ? 'Support Agent' : 'Customer'}</b></span>
        <button className="ghost" onClick={logout}>Log out</button>
      </div>
    </header>
  )
}
