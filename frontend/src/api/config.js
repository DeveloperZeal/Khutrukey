// Where the UI gets its data.
//  - VITE_API_URL set   -> every list comes from the backend (which is fed by the hardware).
//  - VITE_API_URL empty -> built-in demo adapter, so the UI can be developed without a backend.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
export const USE_MOCK = !API_URL

export const POLL_INTERVAL_MS = 15000
export const TOKEN_KEY = 'khutrukey.token'
