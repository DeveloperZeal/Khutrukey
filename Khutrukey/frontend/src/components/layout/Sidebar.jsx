import Link from '../ui/Link'
import Logo from './Logo'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'
import { NAV_ITEMS } from '../../data/nav'
import { useData } from '../../store/useData'
import { stockStatus } from '../../lib/inventory'
import './Sidebar.css'

export default function Sidebar({ activePath, open, onNavigate }) {
  const { inventory, profile } = useData()
  const lowCount = inventory.filter((item) => stockStatus(item) === 'low').length

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Primary navigation">
      <div className="sidebar__brand">
        <Link to="/dashboard" onClick={onNavigate} aria-label="Khutrukey dashboard">
          <Logo />
        </Link>
      </div>

      <nav className="sidebar__nav">
        {NAV_ITEMS.map((item) => {
          const isActive = activePath === item.to
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={`sidebar__link ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.to === '/inventory' && lowCount > 0 && (
                <span className="sidebar__count" title={`${lowCount} items low on stock`}>
                  {lowCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="sidebar__spacer" />

      <div className="sidebar__promo">
        <p className="sidebar__promo-eyebrow">Stock watch</p>
        <p className="sidebar__promo-title">
          {lowCount > 0
            ? `${lowCount} ${lowCount === 1 ? 'item is' : 'items are'} running low`
            : 'Stock levels are healthy'}
        </p>
        <Link
          to={lowCount > 0 ? '/inventory?status=low' : '/inventory'}
          onClick={onNavigate}
          className="link-btn sidebar__promo-link"
        >
          Review inventory <Icon name="arrowRight" size={14} />
        </Link>
      </div>

      <Link
        to="/profile"
        onClick={onNavigate}
        className={`sidebar__user ${activePath === '/profile' ? 'is-active' : ''}`}
        aria-label="Open your profile"
      >
        <Avatar name={profile?.name} size={34} />
        <div>
          <p className="sidebar__user-name">{profile?.name || 'Account'}</p>
          <p className="sidebar__user-id">{profile?.id || ''}</p>
        </div>
        <Icon name="chevronRight" size={15} className="sidebar__user-go" />
      </Link>
    </aside>
  )
}
