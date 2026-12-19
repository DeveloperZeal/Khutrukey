import Icon from './Icon'

export default function ProductTile({ icon = 'box', size = 'md' }) {
  return (
    <span className={`thumb thumb--${size}`}>
      <Icon name={icon} size={size === 'sm' ? 15 : 17} />
    </span>
  )
}
