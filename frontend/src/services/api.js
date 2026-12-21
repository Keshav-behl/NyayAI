import axios from 'axios'
import { API_BASE, getAccessToken, refreshSession, endSession } from './session'

// In local dev VITE_API_URL is empty and Vite's proxy forwards /api to the
// backend. In production it points at the deployed API.
const api = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'nyayai' },
  withCredentials: true,
  timeout: 120000,
})

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

const isAuthCall = (url = '') => /\/auth\/(login|register|refresh|logout)$/.test(url)

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall(original.url)) {
      original._retry = true
      try {
        const { accessToken } = await refreshSession()
        original.headers.Authorization = `Bearer ${accessToken}`
        return api(original)
      } catch {
        endSession()
      }
    }
    return Promise.reject(error)
  },
)

export default api
