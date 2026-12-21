import axios from 'axios'

// The access token lives only in memory. The refresh token is an httpOnly
// cookie the browser sends to /api/v1/auth; JavaScript never sees it.
export const API_BASE = import.meta.env.VITE_API_URL || ''

let accessToken = null
let refreshing = null
const listeners = new Set()

export const getAccessToken = () => accessToken
export function setAccessToken(token) {
  accessToken = token || null
}

// Called when the session ends (refresh failed or logout).
export function onSessionEnd(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function endSession() {
  accessToken = null
  listeners.forEach((fn) => fn())
}

// Single-flight: concurrent callers share one refresh request.
export function refreshSession() {
  if (!refreshing) {
    refreshing = axios
      .post(`${API_BASE}/api/v1/auth/refresh`, null, {
        withCredentials: true,
        headers: { 'X-Requested-With': 'nyayai' },
      })
      .then((res) => {
        setAccessToken(res.data.data.accessToken)
        return res.data.data
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

// Older versions kept tokens in localStorage; remove them.
export function clearLegacyTokens() {
  try {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  } catch {
    // storage unavailable (private mode): nothing to clear
  }
}

// fetch() with the access token, cookies, and one refresh-and-retry on 401.
// Used for streaming responses that axios can't read incrementally.
export async function authFetch(url, options = {}) {
  const send = () => fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.headers || {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  })
  let response = await send()
  if (response.status === 401) {
    try {
      await refreshSession()
    } catch {
      endSession()
      return response
    }
    response = await send()
  }
  return response
}
