import { API_URL } from './config'
import { request, getToken } from './http'

// Contract: see ../../API_CONTRACT.md
// (Profile details stay in the browser: src/lib/profile.js — no backend endpoints.)
export const realApi = {
  getInventory: () => request('GET', '/inventory'),
  getTransactions: () => request('GET', '/transactions'),

  createTransaction: (draft) => request('POST', '/transactions', draft),
  createHardware: (draft) => request('POST', '/inventory', draft),
  updateHardware: (id, patch) => request('PATCH', `/inventory/${encodeURIComponent(id)}`, patch),
  deleteHardware: (id) => request('DELETE', `/inventory/${encodeURIComponent(id)}`),

  /**
   * Live feed pushed by the backend whenever inventory changes or a sale is recorded.
   * Server-Sent Events: GET /events  ->  data: {"type":"inventory"|"transaction"}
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
