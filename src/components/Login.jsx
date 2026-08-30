import React, { useState } from 'react'
import { useApp } from '../context/AppContext.jsx'

export default function Login() {
  const { login, register } = useApp()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password, role)
      } else {
        await login(email.trim(), password)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="stub-tab" aria-hidden="true">SF</div>
        <h1>SupportFlow</h1>
        <p className="muted">AI-assisted customer support desk</p>

        <div className="role-toggle">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
            Log in
          </button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
            Create account
          </button>
        </div>

        {mode === 'register' && (
          <>
            <label>Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ayesha Malik" required />
          </>
        )}

        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />

        {mode === 'register' && (
          <>
            <label>Account type</label>
            <div className="role-toggle">
              <button type="button" className={role === 'customer' ? 'active' : ''} onClick={() => setRole('customer')}>
                Customer
              </button>
              <button type="button" className={role === 'agent' ? 'active' : ''} onClick={() => setRole('agent')}>
                Support Agent
              </button>
            </div>
          </>
        )}

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="primary full" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'register' ? 'Create account →' : 'Log in →'}
        </button>
        <p className="hint">
          Make sure the backend is running on port 5000. Open a second browser (or incognito
          window) and log in as the other role to see tickets sync live.
        </p>
      </form>
    </div>
  )
}
