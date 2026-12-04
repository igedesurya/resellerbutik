export const session = { user: null, ready: false }

let accessToken = null

function setSession(data) {
  accessToken = data.accessToken
  session.user = data.user
}

async function readError(response) {
  try {
    const body = await response.json()
    return new Error(body.message || 'Permintaan gagal.')
  } catch {
    return new Error('Permintaan gagal.')
  }
}

const OFFLINE = 'Tidak bisa terhubung ke server. Periksa internet lalu coba lagi.'

async function send(path, options) {
  try {
    return await fetch(path, options)
  } catch {
    throw new Error(OFFLINE)
  }
}

function expire() {
  accessToken = null
  session.user = null
  window.dispatchEvent(new Event('session-expired'))
}

export async function api(path, options = {}) {
  const run = async () => {
    const headers = new Headers(options.headers || {})
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    return send(path, { ...options, headers, credentials: 'include' })
  }

  let response = await run()
  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    const refreshed = await send('/api/auth/refresh', { method: 'POST', credentials: 'include' })
    if (refreshed.ok) {
      setSession(await refreshed.json())
      response = await run()
    }
    if (response.status === 401) expire()
  }
  if (!response.ok) throw await readError(response)
  if (response.status === 204) return null
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

export async function apiBlob(path) {
  const headers = new Headers()
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const response = await send(path, { headers, credentials: 'include' })
  if (!response.ok) throw await readError(response)
  return response.blob()
}

export async function login(username, password) {
  const response = await send('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  })
  if (!response.ok) throw await readError(response)
  setSession(await response.json())
  return session.user
}

export async function restore() {
  if (session.ready) return session.user
  try {
    const response = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
    if (response.ok) setSession(await response.json())
  } catch {
    // Offline at start-up: show the login page; signing in will say the server cannot be reached.
  }
  session.ready = true
  return session.user
}

export async function logout() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
  accessToken = null
  session.user = null
  session.ready = true
}

export function withQuery(path, params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value)
  })
  const text = query.toString()
  return text ? `${path}?${text}` : path
}
