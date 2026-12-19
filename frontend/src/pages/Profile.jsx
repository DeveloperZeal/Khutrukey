import { useEffect, useState } from 'react'
import PageHeader from '../components/ui/PageHeader'
import Avatar from '../components/ui/Avatar'
import Icon from '../components/ui/Icon'
import { useData } from '../store/useData'
import { useToast } from '../store/toast-context'
import { useRoute } from '../lib/router'
import { getThemePref, setThemePref } from '../lib/theme'
import { formatNumber, formatDateTime } from '../lib/format'

const CONNECTION_TEXT = {
  demo: 'Demo data (no backend configured)',
  live: 'Live stream connected',
  polling: 'Stream unavailable — refreshing every 15 seconds',
  offline: 'Backend not reachable',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Profile() {
  const { profile, updateProfile, changePassword, connection, lastUpdated, apiUrl, inventory, transactions, demo } = useData()
  const toast = useToast()
  const { params } = useRoute()

  const [form, setForm] = useState(profile)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [theme, setTheme] = useState(getThemePref)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [pwSaving, setPwSaving] = useState(false)

  useEffect(() => {
    const section = params.get('section')
    if (section) document.getElementById(section)?.scrollIntoView()
  }, [params])

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))
  const dirty = JSON.stringify(form) !== JSON.stringify(profile)

  const save = async (event) => {
    event.preventDefault()
    const next = {}
    if (!form.name?.trim()) next.name = 'Enter your name.'
    if (!EMAIL_RE.test(form.email || '')) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      const { id, ...patch } = form
      void id
      const saved = await updateProfile(patch)
      setForm(saved)
      toast('Profile saved.')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    setPwError('')
    if (pw.newPassword.length < 8) return setPwError('New password must be at least 8 characters.')
    if (pw.newPassword !== pw.confirm) return setPwError('Passwords do not match.')
    setPwSaving(true)
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      toast('Password updated.')
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwSaving(false)
    }
  }

  const chooseTheme = (value) => {
    setTheme(value)
    setThemePref(value)
  }

  const text = (key, label, props = {}) => (
    <label className={`field ${props.full ? 'field--full' : ''}`}>
      <span className="field__label">{label}</span>
      <input className={`input ${errors[key] ? 'input--error' : ''}`} value={form[key] || ''} onChange={set(key)} {...props.input} />
      {errors[key] && <span className="field__error">{errors[key]}</span>}
    </label>
  )

  return (
    <div className="page">
      <PageHeader title="My Profile" subtitle="Manage your account, business details and preferences" />

      <div className="profile-grid">
        <section className="card profile-card">
          <Avatar name={form.name} size={72} />
          <h2 className="profile-card__name">{profile.name}</h2>
          <p className="profile-card__role">{profile.role} · {profile.businessName}</p>
          <dl className="kv kv--tight profile-card__kv">
            <div className="kv__row"><dt>Account ID</dt><dd>{profile.id}</dd></div>
            <div className="kv__row"><dt>Hardware items</dt><dd>{formatNumber(inventory.length)}</dd></div>
            <div className="kv__row"><dt>Transactions</dt><dd>{formatNumber(transactions.length)}</dd></div>
          </dl>
        </section>

        <div className="profile-main">
          <form className="card" onSubmit={save} noValidate>
            <h2 className="card-title">Personal &amp; business details</h2>
            <div className="form-grid">
              {text('name', 'Full name', { input: { autoComplete: 'name' } })}
              {text('email', 'Email', { input: { type: 'email', autoComplete: 'email' } })}
              {text('phone', 'Phone', { input: { type: 'tel', autoComplete: 'tel' } })}
              {text('role', 'Role', { input: { placeholder: 'Owner, Manager…' } })}
              {text('businessName', 'Business name')}
              {text('panNumber', 'PAN / VAT number', { input: { inputMode: 'numeric' } })}
              {text('address', 'Address', { full: true, input: { autoComplete: 'street-address' } })}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn--ghost" disabled={!dirty || saving} onClick={() => { setForm(profile); setErrors({}) }}>Discard</button>
              <button type="submit" className="btn btn--dark" disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>

          <section className="card" id="preferences">
            <h2 className="card-title">Appearance</h2>
            <div className="seg" role="group" aria-label="Theme">
              {[['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['system', 'System', 'monitor']].map(([key, label, icon]) => (
                <button key={key} type="button" className={`seg__btn seg__btn--icon ${theme === key ? 'is-active' : ''}`} onClick={() => chooseTheme(key)}>
                  <Icon name={icon} size={15} /> {label}
                </button>
              ))}
            </div>
            <p className="field__hint profile-hint">Saved on this device.</p>
          </section>

          <section className="card">
            <h2 className="card-title">Hardware connection</h2>
            <dl className="kv">
              <div className="kv__row">
                <dt>Status</dt>
                <dd><span className={`badge badge--${connection === 'live' ? 'green' : connection === 'offline' ? 'red' : 'amber'}`}><span className="dot" />{CONNECTION_TEXT[connection]}</span></dd>
              </div>
              <div className="kv__row"><dt>Backend</dt><dd>{demo ? 'Built-in demo data' : apiUrl}</dd></div>
              <div className="kv__row"><dt>Last data received</dt><dd>{lastUpdated ? formatDateTime(lastUpdated) : '—'}</dd></div>
            </dl>
          </section>

          <form className="card" id="security" onSubmit={submitPassword} noValidate>
            <h2 className="card-title">Password &amp; security</h2>
            {pwError && <div className="banner banner--error" role="alert"><Icon name="alert" size={16} />{pwError}</div>}
            <div className="form-grid">
              <label className="field field--full">
                <span className="field__label">Current password</span>
                <input className="input" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
              </label>
              <label className="field">
                <span className="field__label">New password</span>
                <input className="input" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
                <span className="field__hint">At least 8 characters.</span>
              </label>
              <label className="field">
                <span className="field__label">Confirm new password</span>
                <input className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn--dark" disabled={pwSaving || !pw.newPassword}>{pwSaving ? 'Updating…' : 'Update password'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
