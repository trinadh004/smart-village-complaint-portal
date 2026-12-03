const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:8080').replace(/\/$/, '')

export async function getComplaints() {
  const response = await fetch(`${API_BASE}/api/complaints`)
  if (!response.ok) throw new Error('Could not load complaints')
  return response.json()
}

export async function getComplaint(id) {
  const response = await fetch(`${API_BASE}/api/complaints/${encodeURIComponent(id)}`)
  if (!response.ok) throw new Error('Complaint not found')
  return response.json()
}

export async function createComplaint(complaint) {
  const response = await fetch(`${API_BASE}/api/complaints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(complaint),
  })
  if (!response.ok) throw new Error('Could not register complaint')
  return response.json()
}

export async function updateComplaint(id, patch) {
  const response = await fetch(`${API_BASE}/api/complaints/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
  if (!response.ok) throw new Error('Could not update complaint')
  return response.json()
}
