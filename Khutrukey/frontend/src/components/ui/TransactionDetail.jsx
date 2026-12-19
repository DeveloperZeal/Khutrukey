import Modal from './Modal'
import StatusBadge from './StatusBadge'
import ProductTile from './ProductTile'
import { formatDateTime, formatNPR, formatPercent, formatNumber } from '../../lib/format'
import { sellMargin } from '../../lib/analytics'
import { navigate } from '../../lib/router'

export default function TransactionDetail({ tx, onClose }) {
  const margin = sellMargin(tx)
  return (
    <Modal title={`Transaction ${tx.id}`} onClose={onClose}>
      <div className="cell-item detail-head">
        <ProductTile icon={tx.icon || 'box'} />
        <div>
          <p className="cell-title">{tx.item}</p>
          <p className="cell-sub">
            {tx.sku}{tx.category ? ` · ${tx.category}` : ''}
          </p>
        </div>
        <span className={`badge badge--${tx.type === 'BUY' ? 'neutral' : 'ink'} detail-head__type`}>{tx.type}</span>
      </div>
      <dl className="kv">
        <div className="kv__row"><dt>Date</dt><dd>{formatDateTime(tx.date)}</dd></div>
        <div className="kv__row"><dt>Status</dt><dd><StatusBadge status={tx.status} /></dd></div>
        <div className="kv__row"><dt>{tx.type === 'SELL' ? 'Customer' : 'Supplier'}</dt><dd>{tx.party || '—'}</dd></div>
        <div className="kv__row"><dt>Quantity</dt><dd>{formatNumber(tx.qty)} units</dd></div>
        <div className="kv__row"><dt>Unit price</dt><dd>{formatNPR(tx.unitPrice)}</dd></div>
        <div className="kv__row"><dt>Fee</dt><dd>{formatNPR(tx.fee)}</dd></div>
        {tx.discount > 0 && <div className="kv__row"><dt>Discount</dt><dd>{formatNPR(tx.discount)}</dd></div>}
        <div className="kv__row"><dt>Total amount</dt><dd>{formatNPR(tx.total)}</dd></div>
        <div className="kv__row">
          <dt>Profit / loss</dt>
          <dd className={tx.pnl > 0 ? 'pnl--pos' : tx.pnl < 0 ? 'pnl--neg' : 'pnl--flat'}>
            {formatNPR(tx.pnl, { signed: true })}
            {margin !== null && ` (${formatPercent(margin, { signed: true })})`}
          </dd>
        </div>
        {tx.notes && <div className="kv__row"><dt>Notes</dt><dd>{tx.notes}</dd></div>}
      </dl>
      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Close</button>
        {tx.type === 'SELL' && (
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => {
              onClose()
              navigate(`/transactions/new?item=${encodeURIComponent(tx.itemId || '')}`)
            }}
          >
            Repeat transaction
          </button>
        )}
      </div>
    </Modal>
  )
}
