import { formatNPR } from '../../lib/format'

export default function BarChart({ data, height = 120 }) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)))
  return (
    <div className="bars" style={{ height }} role="img" aria-label="Profit and loss over time">
      {data.map((d, i) => {
        const h = Math.max(4, (Math.abs(d.value) / max) * 100)
        return (
          <div className="bars__col" key={i} title={`${d.label}: ${formatNPR(d.value, { signed: true, decimals: 0 })}`}>
            <span className={`bars__bar ${d.value < 0 ? 'is-neg' : d.value === 0 ? 'is-zero' : ''}`} style={{ height: `${d.value === 0 ? 4 : h}%` }} />
          </div>
        )
      })}
    </div>
  )
}
