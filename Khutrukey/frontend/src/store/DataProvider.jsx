import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DataContext } from './data-context'
import { api, USE_MOCK, API_URL } from '../api'
import { POLL_INTERVAL_MS } from '../api/config'
import { loadProfile, saveProfile } from '../lib/profile'

/**
 * Single source of truth for everything the hardware reports.
 * connection: 'demo' | 'live' (SSE stream open) | 'polling' (stream down, refetching) | 'offline'
 */
export default function DataProvider({ children }) {
  const [inventory, setInventory] = useState([])
  const [transactions, setTransactions] = useState([])
  // Profile is browser-local only (no backend profile endpoints).
  const [profile, setProfile] = useState(() => loadProfile())
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState(null)
  const [connection, setConnection] = useState(USE_MOCK ? 'demo' : 'offline')
  const [lastUpdated, setLastUpdated] = useState(null)
  const streamUp = useRef(false)

  const refresh = useCallback(async (scope = 'all') => {
    const jobs = []
    if (scope === 'all' || scope === 'inventory') jobs.push(api.getInventory().then(setInventory))
    if (scope === 'all' || scope === 'transaction') jobs.push(api.getTransactions().then(setTransactions))
    await Promise.all(jobs)
    setLastUpdated(new Date())
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      await refresh('all')
      setStatus('ready')
    } catch (err) {
      setError(err)
      setStatus('error')
    }
  }, [refresh])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  // Live feed from the backend + polling fallback.
  useEffect(() => {
    if (status !== 'ready') return undefined
    let timer = null
    let debounce = null
    const pending = new Set()

    const flush = () => {
      const scopes = [...pending]
      pending.clear()
      const scope = scopes.length > 1 || scopes.includes('all') ? 'all' : scopes[0]
      refresh(scope)
        .then(() => !USE_MOCK && setConnection(streamUp.current ? 'live' : 'polling'))
        .catch(() => !USE_MOCK && setConnection('offline'))
    }
    const queue = (scope) => {
      pending.add(scope)
      clearTimeout(debounce)
      debounce = setTimeout(flush, 250)
    }

    const unsubscribe = api.subscribe({
      onOpen: (mode) => {
        streamUp.current = true
        setConnection(mode === 'demo' ? 'demo' : 'live')
      },
      onError: () => {
        streamUp.current = false
        if (!USE_MOCK) setConnection('polling')
      },
      onEvent: (event) => {
        if (event?.type === 'ping') return
        queue(event?.type === 'inventory' || event?.type === 'transaction' ? event.type : 'all')
      },
    })

    if (!USE_MOCK) {
      timer = setInterval(() => {
        if (!streamUp.current) queue('all')
      }, POLL_INTERVAL_MS)
    }

    return () => {
      unsubscribe()
      clearInterval(timer)
      clearTimeout(debounce)
    }
  }, [status, refresh])

  const addTransaction = useCallback(async (draft) => {
    const tx = await api.createTransaction(draft)
    setTransactions((prev) => [tx, ...prev])
    await api.getInventory().then(setInventory)
    setLastUpdated(new Date())
    return tx
  }, [])

  const addHardware = useCallback(async (draft) => {
    const item = await api.createHardware(draft)
    // The backend lists inventory by id ascending, so new items go at the end.
    setInventory((prev) => [...prev, item])
    return item
  }, [])

  const updateHardware = useCallback(async (id, patch) => {
    const item = await api.updateHardware(id, patch)
    setInventory((prev) => prev.map((entry) => (entry.id === id ? item : entry)))
    return item
  }, [])

  const removeHardware = useCallback(async (ids) => {
    const list = Array.isArray(ids) ? ids : [ids]
    await Promise.all(list.map((id) => api.deleteHardware(id)))
    setInventory((prev) => prev.filter((entry) => !list.includes(entry.id)))
  }, [])

  const updateProfile = useCallback((patch) => {
    const next = saveProfile(patch)
    setProfile(next)
    return next
  }, [])

  const value = useMemo(
    () => ({
      inventory,
      transactions,
      profile,
      status,
      error,
      connection,
      lastUpdated,
      apiUrl: API_URL,
      demo: USE_MOCK,
      reload: load,
      refresh,
      addTransaction,
      addHardware,
      updateHardware,
      removeHardware,
      updateProfile,
    }),
    [inventory, transactions, profile, status, error, connection, lastUpdated, load, refresh, addTransaction, addHardware, updateHardware, removeHardware, updateProfile],
  )

  return <DataContext value={value}>{children}</DataContext>
}
