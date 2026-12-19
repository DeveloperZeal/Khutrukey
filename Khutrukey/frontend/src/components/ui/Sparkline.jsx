import { useId } from 'react'

export default function Sparkline({
  points = [12, 16, 13, 19, 17, 24, 22, 30],
  width = 96,
  height = 40,
  tone = 'green',
}) {
  const rawId = useId()
  const gid = `spark-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`
  const max = Math.max(...points)
  const min = Math.min(...points)
  const range = max - min || 1
  const stepX = width / (points.length - 1)
  const coords = points.map((value, index) => [
    index * stepX,
    height - 4 - ((value - min) / range) * (height - 10),
  ])
  const line = coords
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ')
  const area = `${line} L${width} ${height} L0 ${height} Z`
  const [lastX, lastY] = coords[coords.length - 1]
  const color = tone === 'red' ? 'var(--red)' : 'var(--green)'

  return (
    <svg
      className="sparkline"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r="2.8" fill={color} />
    </svg>
  )
}
