import Icon from './Icon'

export default function KpiCard({
  label,
  value,
  icon,
  badge,
  badgeTone = 'green',
  note,
  chart,
  tone = 'plain',
}) {
  return (
    <article className={`kpi ${tone === 'gold' ? 'kpi--gold' : tone === 'green' ? 'kpi--green' : ''}`}>
      <div className="kpi__top">
        <span className="kpi__label">{label}</span>
        {icon && (
          <span className="kpi__icon">
            <Icon name={icon} size={17} />
          </span>
        )}
      </div>
      <div className="kpi__row">
        <span className="kpi__value">{value}</span>
        {chart}
      </div>
      {(badge || note) && (
        <div className="kpi__foot">
          {badge && <span className={`badge badge--${badgeTone}`}>{badge}</span>}
          {note && <span className="kpi__note">{note}</span>}
        </div>
      )}
    </article>
  )
}
