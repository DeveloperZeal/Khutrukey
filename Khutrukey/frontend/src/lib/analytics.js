import { now, withinPeriod } from './periods'

export const DASH_PERIODS = [
  { key: 'all', label: 'All', days: null },
  { key: 'week', label: 'Weekly', days: 7 },
  { key: 'month', label: 'Monthly', days: 30 },
  { key: 'quarter', label: 'Quarterly', days: 90 },
]

const DAY = 86400000

/** Current window and the equal-length window right before it (for "vs previous" badges). */
export function periodRange(key) {
  const period = DASH_PERIODS.find((entry) => entry.key === key) || DASH_PERIODS[0]
  const end = now()
  if (!period.days) return { start: null, end, prevStart: null, prevEnd: null, days: null }
  const start = new Date(end.getTime() - period.days * DAY)
  return { start, end, prevStart: new Date(start.getTime() - period.days * DAY), prevEnd: start, days: period.days }
}

export function filterRange(transactions, start, end) {
  return transactions.filter((tx) => withinPeriod(tx.date, start, end))
}

export function summarize(transactions) {
  let revenue = 0
  let cost = 0
  let pnl = 0
  let sells = 0
  let buys = 0
  for (const tx of transactions) {
    pnl += tx.pnl
    if (tx.type === 'SELL') {
      revenue += tx.total
      sells += 1
    } else {
      cost += tx.total
      buys += 1
    }
  }
  return {
    revenue,
    cost,
    pnl,
    sells,
    buys,
    count: transactions.length,
    volume: revenue + cost,
    margin: revenue > 0 ? (pnl / revenue) * 100 : 0,
  }
}

export function pctChange(current, previous) {
  if (!previous) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

/** Splits [start, end] into n buckets and totals P&L / revenue in each. */
export function bucketSeries(transactions, start, end, buckets = 8) {
  const from = start || (transactions.length ? new Date(Math.min(...transactions.map((tx) => +new Date(tx.date)))) : new Date(end - 7 * DAY))
  const span = Math.max(end - from, DAY)
  const size = span / buckets
  const out = Array.from({ length: buckets }, (_, i) => {
    const bucketStart = new Date(from.getTime() + i * size)
    return { start: bucketStart, pnl: 0, revenue: 0, label: bucketStart.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }
  })
  for (const tx of transactions) {
    const t = new Date(tx.date).getTime()
    if (t < from.getTime() || t > end.getTime()) continue
    const index = Math.min(buckets - 1, Math.floor((t - from.getTime()) / size))
    out[index].pnl += tx.pnl
    if (tx.type === 'SELL') out[index].revenue += tx.total
  }
  return out
}

export function cumulative(values) {
  let running = 0
  return values.map((value) => (running += value))
}

export function sellMargin(tx) {
  return tx.type === 'SELL' && tx.total > 0 ? (tx.pnl / tx.total) * 100 : null
}

export function bestPerformer(transactions) {
  const map = new Map()
  for (const tx of transactions) {
    if (tx.type !== 'SELL') continue
    const entry = map.get(tx.item) || { item: tx.item, pnl: 0, units: 0 }
    entry.pnl += tx.pnl
    entry.units += tx.qty
    map.set(tx.item, entry)
  }
  return [...map.values()].sort((a, b) => b.pnl - a.pnl)[0] || null
}
