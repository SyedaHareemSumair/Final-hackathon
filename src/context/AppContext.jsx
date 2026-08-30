import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { io } from 'socket.io-client'
import { api, API_BASE } from '../utils/api.js'

const AppContext = createContext(null)

const TOKEN_KEY = 'supportflow_token'
const USER_KEY = 'supportflow_user'
const SOCKET_URL = API_BASE.replace('/api', '')

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(loadUser)
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)
  const socketRef = useRef(null)


  useEffect(() => {
    if (!user) return

    api.getTickets().then(setTickets).catch((err) => setError(err.message))

    const socket = io(SOCKET_URL)
    socketRef.current = socket

    socket.on('ticket:created', (ticket) => {
      setTickets((prev) => (prev.some((t) => t._id === ticket._id) ? prev : [ticket, ...prev]))
    })
    socket.on('ticket:updated', (ticket) => {
      setTickets((prev) => prev.map((t) => (t._id === ticket._id ? ticket : t)))
    })
    socket.on('ticket:deleted', ({ id }) => {
      setTickets((prev) => prev.filter((t) => t._id !== id))
    })

    return () => socket.disconnect()
  }, [user])

  const persistSession = (token, u) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
  }

  const register = async (name, email, password, role) => {
    const { token, user: u } = await api.register(name, email, password, role)
    persistSession(token, u)
  }

  const login = async (email, password) => {
    const { token, user: u } = await api.login(email, password)
    persistSession(token, u)
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    socketRef.current?.disconnect()
    setUser(null)
    setTickets([])
  }

 
  const applyLocal = (ticket) =>
    setTickets((prev) =>
      prev.some((t) => t._id === ticket._id)
        ? prev.map((t) => (t._id === ticket._id ? ticket : t))
        : [ticket, ...prev],
    )

  const createTicket = async (subject, description) => applyLocal(await api.createTicket(subject, description))
  const assignTicket = async (id, category, priority) => applyLocal(await api.assignTicket(id, category, priority))
  const setInProgress = async (id) => applyLocal(await api.setInProgress(id))
  const rejectTicket = async (id, reason) => applyLocal(await api.rejectTicket(id, reason))
  const sendMessage = async (id, text) => applyLocal(await api.sendMessage(id, text))
  const resolveTicket = async (id, note) => applyLocal(await api.resolveTicket(id, note))
  const reopenTicket = async (id) => applyLocal(await api.reopenTicket(id))
  const deleteTicket = async (id) => {
    await api.deleteTicket(id)
    setTickets((prev) => prev.filter((t) => t._id !== id))
  }

  return (
    <AppContext.Provider
      value={{
        user,
        register,
        login,
        logout,
        tickets,
        error,
        createTicket,
        assignTicket,
        setInProgress,
        rejectTicket,
        sendMessage,
        resolveTicket,
        reopenTicket,
        deleteTicket,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
