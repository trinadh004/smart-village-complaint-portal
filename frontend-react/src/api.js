const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
const LOCAL_KEY = 'svc_complaints'

function readLocalComplaints() {
  return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]')
}

function writeLocalComplaints(complaints) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(complaints))
}

async function fetchApi(path, options) {
  try {
    const response = await fetch(`${API_BASE}${path}`, options)
    if (!response.ok) return null
    return response
  } catch {
    return null
  }
}

export async function getComplaints() {
  const response = await fetchApi('/api/complaints')
  if (response) return response.json()
  return readLocalComplaints()
}

export async function getComplaint(id) {
  const response = await fetchApi(`/api/complaints/${encodeURIComponent(id)}`)
  if (response) return response.json()
  const complaint = readLocalComplaints().find(item => item.id === id)
  if (!complaint) throw new Error('Complaint not found')
  return complaint
}

export async function createComplaint(complaint) {
  const response = await fetchApi('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(complaint),
  })
  if (response) return response.json()

  const complaints = readLocalComplaints()
  const saved = {
    ...complaint,
    id: `SVC-${String(Date.now()).slice(-6)}`,
    status: 'Submitted',
    assignee: '',
  }
  writeLocalComplaints([saved, ...complaints])
  return saved
}

export async function updateComplaint(id, patch) {
  const response = await fetchApi(`/api/complaints/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
  if (response) return response.json()

  const complaints = readLocalComplaints()
  const index = complaints.findIndex(item => item.id === id)
  if (index === -1) throw new Error('Complaint not found')
  const saved = { ...complaints[index], ...patch }
  complaints[index] = saved
  writeLocalComplaints(complaints)
  return saved
}
