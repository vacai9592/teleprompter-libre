import { useEffect, useState } from 'react'
import { getScript } from '../lib/db'
import type { Script } from '../lib/types'

export function useScript(id: string) {
  const [script, setScript] = useState<Script | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    getScript(id)
      .then((s) => alive && setScript(s ?? null))
      .catch(() => alive && setScript(null))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id])

  return { script, setScript, loading }
}
