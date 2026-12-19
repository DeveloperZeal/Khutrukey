import { useEffect, useState } from 'react'

export function parseHash(hash = window.location.hash) {
  const raw = hash.replace(/^#/, '') || '/dashboard'
  const [pathPart, queryPart = ''] = raw.split('?')
  let path = pathPart || '/dashboard'
  if (!path.startsWith('/')) path = `/${path}`
  if (path === '/') path = '/dashboard'
  return { path, params: new URLSearchParams(queryPart) }
}

export function navigate(to) {
  const next = `#${to.startsWith('/') ? to : `/${to}`}`
  if (window.location.hash === next) return
  window.location.hash = next
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash())

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}
