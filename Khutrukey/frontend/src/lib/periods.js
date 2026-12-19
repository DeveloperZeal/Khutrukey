export function now() {
  return new Date()
}

export function startOfDay(daysBack = 0) {
  const d = now()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysBack)
}

export function startOfMonth() {
  const d = now()
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

export function quarterInfo() {
  const d = now()
  const q = Math.floor(d.getMonth() / 3)
  return { label: `Q${q + 1} ${d.getFullYear()}`, start: new Date(d.getFullYear(), q * 3, 1) }
}

export function withinPeriod(dateStr, start, end) {
  const t = new Date(dateStr).getTime()
  if (start && t < start.getTime()) return false
  if (end && t > end.getTime()) return false
  return true
}
