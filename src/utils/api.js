
const API_BASE = 'http://localhost:5000/api'

function getToken() {
  return localStorage.getItem('supportflow_token')
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const api = {
  register: (name, email, password, role) =>
    request('/auth/register', { method: 'POST', body: { name, email, password, role }, auth: false }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),

  getTickets: () => request('/tickets'),
  createTicket: (subject, description) =>
    request('/tickets', { method: 'POST', body: { subject, description } }),
  assignTicket: (id, category, priority) =>
    request(`/tickets/${id}/assign`, { method: 'PATCH', body: { category, priority } }),
  setInProgress: (id) => request(`/tickets/${id}/in-progress`, { method: 'PATCH' }),
  rejectTicket: (id, reason) =>
    request(`/tickets/${id}/reject`, { method: 'PATCH', body: { reason } }),
  sendMessage: (id, text) =>
    request(`/tickets/${id}/messages`, { method: 'POST', body: { text } }),
  resolveTicket: (id, note) =>
    request(`/tickets/${id}/resolve`, { method: 'PATCH', body: { note } }),
  reopenTicket: (id) => request(`/tickets/${id}/reopen`, { method: 'PATCH' }),
  deleteTicket: (id) => request(`/tickets/${id}`, { method: 'DELETE' }),
}

export { API_BASE }
