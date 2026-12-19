import { API_URL } from './config'
import { request, getToken } from './http'

// Contract: see ../../API_CONTRACT.md
export const realApi = {
  getInventory: () => request('GET', '/inventory'),
  getTransactions: () => request('GET', '/transactions'),
  getProfile: () => request('GET', '/me'),

  createTransaction: (draft) => request('POST', '/transactions', draft),
  createHardware: (draft) => request('POST', '/inventory', draft),
  updateHardware: (id, patch) => request('PATCH', `/inventory/${encodeURIComponent(id)}`, patch),
  deleteHardware: (id) => request('DELETE', `/inventory/${encodeURIComponent(id)}`),

  updateProfile: (patch) => request('PATCH', '/me', patch),
  changePassword: (payload) => request('POST', '/me/password', payload),

  /**
   * Live feed pushed by the backend whenever a device reports a transaction or a stock change.
   * Server-Sent Events: GET /events  ->  data: {"type":"inventory"|"transaction"|"profile"}
   * Returns an unsubscribe function.
   */
  subscribe({ onEvent, onOpen, onError }) {
    if (typeof EventSource === 'undefined') {
      onError?.()
      return () => {}
    }
    const token = getToken()
    const url = `${API_URL}/events${token ? `?token=${encodeURIComponent(token)}` : ''}`
    const source = new EventSource(url)
    source.onopen = () => onOpen?.()
    source.onerror = () => onError?.()
    source.onmessage = (event) => {
      try {
        onEvent?.(JSON.parse(event.data))
      } catch {
        onEvent?.({ type: 'all' })
      }
    }
    return () => source.close()
  },
}
