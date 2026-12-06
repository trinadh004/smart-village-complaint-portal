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
  return fetchApi('/api/auth/admin/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: account.name,
      mobile: account.mobile,
      password: account.password,
      department: account.department,
      governmentId: account.governmentId?.name || 'Government ID',
    }),
  })
}

export async function loginAdmin(credentials) {
  return fetchApi('/api/auth/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
}
