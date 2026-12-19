import { useEffect, useRef, useState } from 'react'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'
import Menu from '../ui/Menu'
import { getThemePref, setThemePref } from '../../lib/theme'
import { useData } from '../../store/useData'
import { navigate } from '../../lib/router'
import { stockStatus, STOCK_LABEL } from '../../lib/inventory'
import { formatNumber, formatTime } from '../../lib/format'
import './Topbar.css'

const CONNECTION = {
  demo: { dot: 'dot--amber', label: 'Demo data' },
  live: { dot: 'dot--live', label: 'Live from hardware' },
  polling: { dot: 'dot--amber', label: 'Refreshing every 15s' },
  offline: { dot: 'dot--red', label: 'Backend offline' },
}

export default function Topbar({ onMenu }) {
  const { inventory, transactions, profile, connection, lastUpdated, demo } = useData()
  const [bellOpen, setBellOpen] = useState(false)
  const [theme, setTheme] = useState(getThemePref)
  const bellWrapRef = useRef(null)

  const alerts = inventory.filter((item) => stockStatus(item) !== 'in')

  useEffect(() => {
    if (!bellOpen) return undefined
    const onPointerDown = (event) => {
      if (bellWrapRef.current && !bellWrapRef.current.contains(event.target)) {
        setBellOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [bellOpen])

  const toggleTheme = () => {
    const dark = document.documentElement.dataset.theme === 'dark'
    const next = dark ? 'light' : 'dark'
    setThemePref(next)
    setTheme(next)
  }

  const goToAlert = (item) => {
    setBellOpen(false)
    navigate(`/inventory?status=${stockStatus(item)}`)
  }

  return (
    <header className="topbar">
      <button type="button" className="icon-btn topbar__menu" onClick={onMenu} aria-label="Open navigation menu">
        <Icon name="menu" size={20} />
      </button>

      <div className="topbar__status">
        <span className={`dot ${CONNECTION[connection].dot}`} />
        <strong>{CONNECTION[connection].label}</strong>
        <span className="topbar__sep" />
        <span>
          {inventory.length} SKUs · {formatNumber(transactions.length)} entries
          {lastUpdated && !demo && ` · updated ${formatTime(lastUpdated)}`}
        </span>
      </div>

      <div className="topbar__actions">
        <button
          type="button"
          className="icon-btn icon-btn--bordered"
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
        >
          <Icon name={document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'} size={17} />
        </button>

        <div className="topbar__bell-wrap" ref={bellWrapRef}>
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={() => setBellOpen((prev) => !prev)}
            aria-label={`Stock alerts (${alerts.length})`}
            aria-expanded={bellOpen}
          >
            <Icon name="bell" size={17} />
            {alerts.length > 0 && <span className="topbar__bell-count">{alerts.length}</span>}
          </button>

          {bellOpen && (
            <div className="popover">
              <div className="popover__head">
                <span className="popover__title">Stock alerts</span>
                <span className="badge badge--amber">{alerts.length} open</span>
              </div>

              {alerts.length === 0 ? (
                <p className="popover__empty">All stock levels are healthy.</p>
              ) : (
                <div className="popover__list">
                  {alerts.map((item) => {
                    const status = stockStatus(item)
                    return (
                      <button
                        type="button"
                        className="popover__item"
                        key={item.id}
                        onClick={() => goToAlert(item)}
                      >
                        <span className="thumb thumb--sm">
                          <Icon name="box" size={15} />
                        </span>
                        <span>
                          <span className="popover__item-name">{item.name}</span>
                          <span className="popover__item-sub">
                            {item.stock} in stock · restock at {item.restockLevel}
                          </span>
                        </span>
                        <span className={`badge badge--${status === 'out' ? 'red' : 'amber'}`}>
                          {STOCK_LABEL[status]}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              <button
                type="button"
                className="link-btn popover__foot"
                onClick={() => {
                  setBellOpen(false)
                  navigate('/inventory')
                }}
              >
                Open inventory <Icon name="arrowRight" size={14} />
              </button>
            </div>
          )}
        </div>

        <Menu
          trigger={({ toggle, props }) => (
            <button type="button" className="topbar__user" onClick={toggle} {...props}>
              <Avatar name={profile?.name} />
              <span className="topbar__user-name">{profile?.name || 'Account'}</span>
              <Icon name="chevronDown" size={14} />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="menu__who">
                <Avatar name={profile?.name} size={36} />
                <div>
                  <p className="menu__who-name">{profile?.name}</p>
                  <p className="menu__who-sub">{profile?.email}</p>
                </div>
              </div>
              <button type="button" className="menu__item" role="menuitem" onClick={() => { close(); navigate('/profile') }}>
                <Icon name="user" size={15} /> My profile
              </button>
              <button type="button" className="menu__item" role="menuitem" onClick={() => { close(); navigate('/profile?section=security') }}>
                <Icon name="lock" size={15} /> Password & security
              </button>
              <button type="button" className="menu__item" role="menuitem" onClick={() => { close(); toggleTheme() }}>
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} /> {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
            </>
          )}
        </Menu>
      </div>
    </header>
  )
}
