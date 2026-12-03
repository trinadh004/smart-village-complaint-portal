const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

async function apiRequest(path, options) {
  const response = await fetch(`${API_BASE}${path}`, options)
  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    throw new Error(body?.error || 'The server could not complete your request')
  }
  return body
}

export function getComplaints() {
  return apiRequest('/api/complaints')
}

export function getComplaint(id) {
  return apiRequest(`/api/complaints/${encodeURIComponent(id)}`)
}

export function createComplaint(complaint) {
  return apiRequest('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(complaint),
  })
}

export function updateComplaint(id, patch) {
  return apiRequest(`/api/complaints/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}
