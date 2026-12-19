import { useMemo, useState } from 'react'
import PageHeader from '../components/ui/PageHeader'
import Link from '../components/ui/Link'
import Icon from '../components/ui/Icon'
import { useData } from '../store/useData'
import { useRoute } from '../lib/router'
import { formatNPR, formatNumber, formatPercent } from '../lib/format'
import { CATEGORIES } from '../data/inventory'

const CUSTOM = '__custom__'

function localNow() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export default function TransactionForm() {
  const { inventory, addTransaction } = useData()
  const { params } = useRoute()
  const initialItem = inventory.find((i) => String(i.id) === params.get('item'))

  const [itemId, setItemId] = useState(String(initialItem?.id || inventory[0]?.id || CUSTOM))
  const [itemName, setItemName] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [qty, setQty] = useState('1')
  const [price, setPrice] = useState('') // '' = follow the item's list price
  const [fee, setFee] = useState('0')
  const [discount, setDiscount] = useState('0')
  const [party, setParty] = useState('')
  const [date, setDate] = useState(localNow)
  const [status, setStatus] = useState('Completed')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const [done, setDone] = useState(null)

  const item = inventory.find((i) => String(i.id) === itemId) || null
  const defaultPrice = item ? item.price : ''
  const shownPrice = price !== '' ? price : String(defaultPrice)

  const n = { qty: Number(qty), price: Number(shownPrice), fee: Number(fee) || 0, discount: Number(discount) || 0 }
  const summary = useMemo(() => {
    const total = (n.qty || 0) * (n.price || 0)
    const pnl = (item ? (n.price - item.costPrice) * n.qty : total) - n.fee - n.discount
    const after = item ? item.stock - n.qty : null
    return { total, pnl, after, margin: total > 0 ? (pnl / total) * 100 : null }
  }, [n.qty, n.price, n.fee, n.discount, item])

  const oversell = item && n.qty > item.stock
  const belowCost = item && n.price > 0 && n.price < item.costPrice

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (itemId === CUSTOM && !itemName.trim()) next.item = 'Enter an item name.'
    if (!Number.isInteger(n.qty) || n.qty < 1) next.qty = 'Quantity must be a whole number of 1 or more.'
    if (!(n.price > 0)) next.price = 'Enter a price above 0.'
    if (n.fee < 0) next.fee = 'Fee cannot be negative.'
    if (n.discount < 0) next.discount = 'Discount cannot be negative.'
    if (oversell) next.qty = `Only ${item.stock} units in stock.`
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    setServerError('')
    try {
      const tx = await addTransaction({
        type: 'SELL',
        itemId: item ? item.id : null,
        itemName: item ? item.name : itemName.trim(),
        category: item ? '' : category,
        qty: n.qty,
        unitPrice: n.price,
        fee: n.fee,
        discount: n.discount,
        party: party.trim(),
        status,
        notes: notes.trim(),
        date: new Date(date).toISOString(),
      })
      setDone(tx)
      setQty('1'); setFee('0'); setDiscount('0'); setParty(''); setNotes(''); setPrice('')
      setDate(localNow())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setServerError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const err = (key) => errors[key] && <span className="field__error">{errors[key]}</span>

  return (
    <div className="page">
      <PageHeader
        title="Transaction Form"
        crumbs={[{ label: 'Transactions', to: '/transactions' }, { label: 'New' }]}
      />

      {done && (
        <div className="banner banner--success" role="status">
          <Icon name="check" size={16} />
          <span>{done.id} recorded — sold {formatNumber(done.qty)} × {done.item} ({formatNPR(done.total, { decimals: 0 })}).</span>
          <Link to="/transactions" className="link-btn">View ledger <Icon name="arrowRight" size={14} /></Link>
          <button type="button" className="icon-btn banner__close" onClick={() => setDone(null)} aria-label="Dismiss"><Icon name="close" size={16} /></button>
        </div>
      )}
      {serverError && <div className="banner banner--error" role="alert"><Icon name="alert" size={16} />{serverError}</div>}

      <form className="tx-layout" onSubmit={submit} noValidate>
        <section className="card">
          <div className="form-grid">
            <label className="field field--full">
              <span className="field__label">Hardware item</span>
              <select className="select" value={itemId} onChange={(e) => { setItemId(e.target.value); setPrice('') }}>
                {inventory.map((i) => <option key={i.id} value={i.id}>{i.name} — {i.code} ({formatNumber(i.stock)} in stock)</option>)}
                <option value={CUSTOM}>Other item (not in inventory)</option>
              </select>
            </label>

            {itemId === CUSTOM && (
              <>
                <label className="field">
                  <span className="field__label">Item name</span>
                  <input className={`input ${errors.item ? 'input--error' : ''}`} value={itemName} onChange={(e) => setItemName(e.target.value)} />
                  {err('item')}
                </label>
                <label className="field">
                  <span className="field__label">Category</span>
                  <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
              </>
            )}

            <label className="field">
              <span className="field__label">Quantity</span>
              <input className={`input ${errors.qty ? 'input--error' : ''}`} type="number" min="1" step="1" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
              {err('qty')}
            </label>
            <label className="field">
              <span className="field__label">Unit price (NPR)</span>
              <input className={`input ${errors.price ? 'input--error' : ''}`} type="number" min="0" step="0.01" inputMode="decimal" value={shownPrice}
                onChange={(e) => setPrice(e.target.value)} />
              {err('price')}
              {item && <span className="field__hint">List price {formatNPR(item.price)}</span>}
            </label>
            <label className="field">
              <span className="field__label">Fee (NPR)</span>
              <input className={`input ${errors.fee ? 'input--error' : ''}`} type="number" min="0" step="0.01" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} />
              {err('fee')}
            </label>
            <label className="field">
              <span className="field__label">Discount (NPR)</span>
              <input className={`input ${errors.discount ? 'input--error' : ''}`} type="number" min="0" step="0.01" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              {err('discount')}
            </label>
            <label className="field">
              <span className="field__label">Customer (optional)</span>
              <input className="input" value={party} onChange={(e) => setParty(e.target.value)} placeholder="e.g. Pokhara Electronics" />
            </label>
            <label className="field">
              <span className="field__label">Date &amp; time</span>
              <input className="input" type="datetime-local" value={date} max={localNow()} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Status</span>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option>Completed</option>
                <option>Processing</option>
              </select>
            </label>
            <label className="field field--full">
              <span className="field__label">Notes (optional)</span>
              <textarea className="textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
          </div>
        </section>

        <aside className="card tx-summary">
          <h2 className="card-title">Summary</h2>
          <dl className="kv">
            <div className="kv__row"><dt>Subtotal</dt><dd>{formatNPR(summary.total)}</dd></div>
            <div className="kv__row"><dt>Fee</dt><dd>{formatNPR(n.fee)}</dd></div>
            <div className="kv__row"><dt>Discount</dt><dd>{formatNPR(n.discount)}</dd></div>
            <div className="kv__row">
              <dt>Estimated profit</dt>
              <dd className={summary.pnl > 0 ? 'pnl--pos' : summary.pnl < 0 ? 'pnl--neg' : 'pnl--flat'}>
                {formatNPR(summary.pnl, { signed: true })}
                {summary.margin !== null && ` (${formatPercent(summary.margin, { signed: true })})`}
              </dd>
            </div>
            {item && <div className="kv__row"><dt>Stock after</dt><dd>{formatNumber(Math.max(0, summary.after))} units</dd></div>}
          </dl>
          {oversell && <p className="note note--red"><Icon name="alert" size={15} /> Not enough stock — only {item.stock} units available.</p>}
          {belowCost && !oversell && <p className="note note--amber"><Icon name="alert" size={15} /> Selling below cost ({formatNPR(item.costPrice)}).</p>}
          <button type="submit" className="btn btn--dark btn--block" disabled={saving}>{saving ? 'Saving…' : 'Record sale'}</button>
          <Link to="/transactions" className="btn btn--ghost btn--block">Cancel</Link>
        </aside>
      </form>
    </div>
  )
}
