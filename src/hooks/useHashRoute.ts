import { useCallback, useEffect, useState } from 'react'

export type Route =
  | { name: 'list' }
  | { name: 'edit'; id: string }
  | { name: 'prompter'; id: string }
  | { name: 'record'; id: string }

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [view, id] = parts
  if (id) {
    const decoded = decodeURIComponent(id)
    if (view === 'editar') return { name: 'edit', id: decoded }
    if (view === 'prompter') return { name: 'prompter', id: decoded }
    if (view === 'grabar') return { name: 'record', id: decoded }
  }
  return { name: 'list' }
}

export function routeToHash(r: Route): string {
  switch (r.name) {
    case 'edit':
      return `#/editar/${encodeURIComponent(r.id)}`
    case 'prompter':
      return `#/prompter/${encodeURIComponent(r.id)}`
    case 'record':
      return `#/grabar/${encodeURIComponent(r.id)}`
    default:
      return '#/'
  }
}

/** Rutas por hash: funcionan en GitHub Pages y el botón "atrás" de Android las respeta. */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() => parse(location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parse(location.hash))
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])

  const navigate = useCallback((r: Route, replace = false) => {
    const hash = routeToHash(r)
    const depth = (history.state?.depth ?? 0) + (replace ? 0 : 1)
    if (replace) history.replaceState({ depth: history.state?.depth ?? 0 }, '', hash)
    else history.pushState({ depth }, '', hash)
    setRoute(parse(hash))
  }, [])

  /** Vuelve atrás dentro de la app; si se entró directo a una pantalla interna, va a la lista. */
  const goBack = useCallback(() => {
    if ((history.state?.depth ?? 0) > 0) history.back()
    else navigate({ name: 'list' }, true)
  }, [navigate])

  return { route, navigate, goBack }
}
