// Profile details are kept only in this browser (localStorage).
// The backend has no profile endpoints; nothing here is ever sent to the server.

const PROFILE_KEY = 'khutrukey.profile'

export const DEFAULT_PROFILE = {
  id: '3kLb5I...I0Kf',
  name: 'Adrian',
  email: 'adrian@khutrukey.com',
  phone: '+977 98XXXXXXXX',
  role: 'Owner',
  businessName: 'Khutrukey',
  panNumber: '',
  address: 'Pokhara, Gandaki Pradesh, Nepal',
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...DEFAULT_PROFILE }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PROFILE }
    return { ...DEFAULT_PROFILE, ...parsed, id: DEFAULT_PROFILE.id }
  } catch {
    return { ...DEFAULT_PROFILE }
  }
}

export function saveProfile(patch) {
  const next = { ...loadProfile(), ...patch, id: DEFAULT_PROFILE.id }
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  } catch {
    // Storage unavailable: the change still applies for this session.
  }
  return next
}
