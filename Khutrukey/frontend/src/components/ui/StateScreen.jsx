import Icon from './Icon'

export function LoadingScreen({ message = 'Loading data from the hardware ledger…' }) {
  return (
    <div className="state-screen" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}

export function ErrorScreen({ error, apiUrl, onRetry }) {
  return (
    <div className="state-screen">
      <span className="state-screen__icon">
        <Icon name="alert" size={22} />
      </span>
      <h2>Can’t load your data</h2>
      <p>{error?.message || 'Something went wrong while talking to the backend.'}</p>
      {apiUrl && (
        <p className="state-screen__hint">
          Expected the backend at <code>{apiUrl}</code>
        </p>
      )}
      <button type="button" className="btn btn--dark" onClick={onRetry}>
        <Icon name="refresh" size={15} /> Try again
      </button>
    </div>
  )
}
