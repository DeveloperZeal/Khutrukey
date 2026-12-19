import { useEffect, useState } from 'react'
import DataProvider from './store/DataProvider'
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import Transactions from './pages/Transactions'
import TransactionForm from './pages/TransactionForm'
import Profile from './pages/Profile'
import ToastProvider from './store/ToastProvider'
import { useData } from './store/useData'
import { LoadingScreen, ErrorScreen } from './components/ui/StateScreen'
import { useRoute } from './lib/router'
import './App.css'

const TITLES = {
  '/dashboard': 'Dashboard',
  '/inventory': 'Inventory',
  '/transactions': 'Transactions',
  '/transactions/new': 'Transaction Form',
  '/profile': 'My Profile',
}

function renderPage(path) {
  switch (path) {
    case '/inventory':
      return <Inventory />
    case '/transactions':
      return <Transactions />
    case '/transactions/new':
      return <TransactionForm />
    case '/profile':
      return <Profile />
    case '/dashboard':
    default:
      return <Dashboard />
  }
}

function Shell({ pageName, routeKey, menuOpen, setMenuOpen }) {
  const { status, error, reload, apiUrl } = useData()
  return (
    <div className="app">
      <Sidebar activePath={pageName} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <div className="app__main">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="app__content" key={routeKey}>
          {status === 'loading' && <LoadingScreen />}
          {status === 'error' && <ErrorScreen error={error} apiUrl={apiUrl} onRetry={reload} />}
          {status === 'ready' && renderPage(pageName)}
        </main>
      </div>
    </div>
  )
}

export default function App() {
  const { path, params } = useRoute()
  const [menuOpen, setMenuOpen] = useState(false)
  const routeKey = `${path}?${params.toString()}`
  const pageName = TITLES[path] ? path : '/dashboard'

  useEffect(() => {
    document.title = `${TITLES[pageName]} · Khutrukey`
  }, [pageName])

  return (
    <ToastProvider>
      <DataProvider>
        <Shell pageName={pageName} routeKey={routeKey} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      </DataProvider>
    </ToastProvider>
  )
}
