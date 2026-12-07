const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

async function fetchApi(path, options = {}) {
  const session = JSON.parse(localStorage.getItem('svc_session') || 'null')
  const headers = { ...(options.headers || {}) }
  if (session?.token) headers.Authorization = `Bearer ${session.token}`

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      message = body.message || body.error || message
    } catch {}
    throw new Error(message)
  }
  return response.status === 204 ? null : response.json()
}

export async function getComplaints() {
  return fetchApi('/api/complaints')
}

export async function getComplaint(id) {
  return fetchApi(`/api/complaints/${encodeURIComponent(id)}`)
}

export async function createComplaint(complaint) {
  return fetchApi('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(complaint),
  })
}

export async function updateComplaint(id, patch) {
  return fetchApi(`/api/complaints/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export async function registerAdmin(account) {
  const formData = new FormData()
  formData.append('name', account.name)
  formData.append('mobile', account.mobile)
  formData.append('password', account.password)
  formData.append('department', account.department)
  formData.append('governmentId', account.governmentId)

  return fetchApi('/api/auth/admin/register', {
    method: 'POST',
    body: formData,
  })
}

export async function loginAdmin(credentials) {
  return fetchApi('/api/auth/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
}
