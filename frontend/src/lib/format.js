export function formatNumber(value, decimals = 0) {
  return (Number(value) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatNPR(value, { signed = false, decimals = 2 } = {}) {
  const num = Number(value) || 0
  const abs = Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  const prefix = num < 0 ? '-' : signed && num > 0 ? '+' : ''
  return `${prefix}NPR ${abs}`
}

export function formatPercent(value, { signed = false, decimals = 1 } = {}) {
  const num = Number(value) || 0
  const prefix = num < 0 ? '-' : signed && num > 0 ? '+' : ''
  return `${prefix}${Math.abs(num).toFixed(decimals)}%`
}

const dateFmt = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const timeFmt = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

export function formatDate(value) {
  return dateFmt.format(new Date(value))
}

export function formatTime(value) {
  return timeFmt.format(new Date(value))
}

export function formatDateTime(value) {
  return `${formatDate(value)}, ${formatTime(value)}`
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'KH'
  return (parts[0][0] + (parts[1]?.[0] || parts[0][1] || '')).toUpperCase()
}

/** Number only (no "NPR" prefix) for dense tables whose header already says NPR. */
export function formatAmount(value, { signed = false, decimals = 0 } = {}) {
  return formatNPR(value, { signed, decimals }).replace('NPR ', '')
}

const shortDateFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' })
export function formatShortDateTime(value) {
  return `${shortDateFmt.format(new Date(value))}, ${formatTime(value)}`
}
