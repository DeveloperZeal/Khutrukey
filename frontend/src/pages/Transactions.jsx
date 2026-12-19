import { useMemo, useState } from 'react'
import PageHeader from '../components/ui/PageHeader'
import KpiCard from '../components/ui/KpiCard'
import Sparkline from '../components/ui/Sparkline'
import Pagination from '../components/ui/Pagination'
import StatusBadge from '../components/ui/StatusBadge'
import TransactionDetail from '../components/ui/TransactionDetail'
import Link from '../components/ui/Link'
import Icon from '../components/ui/Icon'
import { useData } from '../store/useData'
import { formatNPR, formatAmount, formatNumber, formatPercent, formatShortDateTime } from '../lib/format'
import { startOfDay, startOfMonth, quarterInfo, now } from '../lib/periods'
import { summarize, bucketSeries, cumulative, filterRange } from '../lib/analytics'
import { downloadCSV } from '../lib/csv'
import { CATEGORIES } from '../data/inventory'

const PAGE_SIZE = 8

export default function Transactions() {
  const { transactions } = useData()
  const quarter = quarterInfo()
  const [range, setRange] = useState('all')
  const [type, setType] = useState('all')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState('newest')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)

  const RANGES = [
    { key: 'all', label: 'All TXs' },
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'Last 7 Days' },
    { key: 'month', label: 'This Month' },
    { key: 'quarter', label: quarter.label },
    { key: 'custom', label: 'Custom Range' },
  ]

  const filtered = useMemo(() => {
    let start = null
    let end = null
    if (range === 'today') start = startOfDay(0)
    if (range === 'week') start = startOfDay(6)
    if (range === 'month') start = startOfMonth()
    if (range === 'quarter') start = quarter.start
    if (range === 'custom') {
      start = from ? new Date(`${from}T00:00:00`) : null
      end = to ? new Date(`${to}T23:59:59`) : null
    }
    const q = query.trim().toLowerCase()
    return filterRange(transactions, start, end)
      .filter((tx) => type === 'all' || tx.type === type)
      .filter((tx) => category === 'all' || tx.category === category)
      .filter((tx) => !q || `${tx.id} ${tx.item} ${tx.sku} ${tx.party || ''} ${tx.status}`.toLowerCase().includes(q))
      .sort((a, b) => (order === 'newest' ? +new Date(b.date) - +new Date(a.date) : +new Date(a.date) - +new Date(b.date)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, range, type, category, query, order, from, to])

  const sum = useMemo(() => summarize(filtered), [filtered])
  const trend = useMemo(() => {
    if (!filtered.length) return [0, 0]
    const times = filtered.map((tx) => +new Date(tx.date))
    return cumulative(bucketSeries(filtered, new Date(Math.min(...times)), now(), 8).map((b) => b.pnl))
  }, [filtered])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const reset = (fn) => (value) => { fn(value); setPage(1) }

  const exportCsv = () =>
    downloadCSV('khutrukey-transactions.csv',
      ['TX ID', 'Date', 'Type', 'Item', 'SKU', 'Party', 'Quantity', 'Unit price (NPR)', 'Fee (NPR)', 'Discount (NPR)', 'Total (NPR)', 'P&L (NPR)', 'Status'],
      filtered.map((tx) => [tx.id, tx.date, tx.type, tx.item, tx.sku, tx.party || '', tx.qty, tx.unitPrice, tx.fee, tx.discount, tx.total, tx.pnl, tx.status]))

  return (
    <div className="page">
      <PageHeader
        title="Transactions Ledger"
        crumbs={[{ label: 'Hardware', to: '/dashboard' }, { label: 'Transactions' }]}
        actions={
          <>
            <Link to="/transactions/new" className="btn btn--dark"><Icon name="plus" size={15} /> New Transaction</Link>
            <button type="button" className="btn btn--ghost" onClick={exportCsv} disabled={!filtered.length}><Icon name="download" size={15} /> Export CSV</button>
          </>
        }
      />

      <div className="grid-4">
        <KpiCard label="Total Volume" value={formatNPR(sum.volume, { decimals: 0 })} icon="layers" note={`${formatNumber(sum.count)} transactions`} />
        <KpiCard label="Total Buy (Cost)" value={formatNPR(sum.cost, { decimals: 0 })} icon="download" note={`${sum.buys} purchases`} />
        <KpiCard label="Total Sell (Revenue)" value={formatNPR(sum.revenue, { decimals: 0 })} icon="receipt" note={`${sum.sells} sales`} />
        <KpiCard
          label="Net Profit & Loss"
          icon="trendUp"
          value={formatNPR(sum.pnl, { signed: true, decimals: 0 })}
          badge={sum.revenue > 0 ? `${formatPercent(sum.margin, { signed: true })} P&L` : undefined}
          badgeTone={sum.pnl >= 0 ? 'green' : 'red'}
          chart={<Sparkline points={trend} width={84} tone={sum.pnl < 0 ? 'red' : 'green'} />}
        />
      </div>

      <div className="toolbar toolbar--spaced">
        <div className="pill-group">
          {RANGES.map((r) => (
            <button key={r.key} type="button" className={`pill ${range === r.key ? 'is-active' : ''}`} onClick={() => reset(setRange)(r.key)}>{r.label}</button>
          ))}
        </div>
        {range === 'custom' && (
          <div className="toolbar__group">
            <input className="input input--date" type="date" value={from} max={to || undefined} onChange={(e) => reset(setFrom)(e.target.value)} aria-label="From date" />
            <span className="muted">to</span>
            <input className="input input--date" type="date" value={to} min={from || undefined} onChange={(e) => reset(setTo)(e.target.value)} aria-label="To date" />
          </div>
        )}
        <div className="toolbar__right">
          <label className="search">
            <Icon name="search" size={16} />
            <input className="input" type="search" placeholder="Filter by item, party, status…" value={query} onChange={(e) => reset(setQuery)(e.target.value)} aria-label="Filter transactions" />
          </label>
        </div>
      </div>

      <div className="toolbar">
        <div className="pill-group">
          {[['all', 'All Types'], ['SELL', 'Sell']].map(([key, label]) => (
            <button key={key} type="button" className={`pill ${type === key ? 'is-active' : ''}`} onClick={() => reset(setType)(key)}>{label}</button>
          ))}
        </div>
        <div className="toolbar__right">
          <select className="select select--compact" value={category} onChange={(e) => reset(setCategory)(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="select select--compact" value={order} onChange={(e) => reset(setOrder)(e.target.value)} aria-label="Sort by date">
            <option value="newest">Date: Newest</option>
            <option value="oldest">Date: Oldest</option>
          </select>
        </div>
      </div>

      <div className="table-card table-card--spaced">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>TX ID</th><th>Date</th><th>Type</th><th>Item</th>
                <th className="num">Quantity</th><th className="num">Price (NPR)</th><th className="num">Fee</th>
                <th className="num">Total</th><th className="num">P&amp;L (%)</th><th>Status</th><th style={{ width: 44 }} aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {rows.map((tx) => {
                const pct = tx.total > 0 ? (tx.pnl / tx.total) * 100 : null
                return (
                  <tr key={tx.id} className="is-clickable" onClick={() => setSelected(tx)}>
                    <td className="mono">#{tx.id}</td>
                    <td className="mono">{formatShortDateTime(tx.date)}</td>
                    <td><span className={`badge ${tx.type === 'BUY' ? 'badge--green' : 'badge--red'}`}>{tx.type}</span></td>
                    <td>
                      <span className="cell-title">{tx.item}</span>
                    </td>
                    <td className="num">× {formatNumber(tx.qty)}</td>
                    <td className="num">{formatAmount(tx.unitPrice)}</td>
                    <td className="num">{formatAmount(tx.fee)}</td>
                    <td className="num">{formatAmount(tx.total)}</td>
                    <td className="num">
                      <span className={tx.pnl > 0 ? 'pnl--pos' : tx.pnl < 0 ? 'pnl--neg' : 'pnl--flat'}>
                        {pct !== null ? formatPercent(pct, { signed: true }) : '—'}
                      </span>
                    </td>
                    <td><StatusBadge status={tx.status} /></td>
                    <td>
                      <button type="button" className="icon-btn icon-btn--sm" aria-label={`View ${tx.id}`} onClick={(e) => { e.stopPropagation(); setSelected(tx) }}>
                        <Icon name="eye" size={16} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="table-empty">{transactions.length === 0 ? 'No transactions yet. They appear here as soon as your hardware reports them.' : 'No transactions match these filters.'}</p>
          )}
        </div>
        <div className="table-foot">
          <span>{filtered.length === 0 ? 'Showing 0 transactions' : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${(safePage - 1) * PAGE_SIZE + rows.length} of ${filtered.length} transactions`}</span>
          <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
        </div>
      </div>

      {selected && <TransactionDetail tx={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
