const TONES = {
  completed: 'green',
  'in stock': 'green',
  active: 'green',
  synced: 'green',
  processing: 'amber',
  'low stock': 'amber',
  pending: 'amber',
  'out of stock': 'red',
  failed: 'red',
}

export default function StatusBadge({ status }) {
  const tone = TONES[String(status).toLowerCase()] || 'neutral'
  return (
    <span className={`badge badge--${tone}`}>
      <span className="dot" />
      {status}
    </span>
  )
}
