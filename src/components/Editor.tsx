import { useEffect, useRef, useState } from 'react'
import type { Route } from '../hooks/useHashRoute'
import { useScript } from '../hooks/useScript'
import { deleteScript, saveScript } from '../lib/db'
import { countWords, estimateDuration } from '../lib/text'
import type { Script } from '../lib/types'
import { Loading, NotFound } from './NotFound'
import { Button, IconButton } from './ui'

const DEFAULT_TITLE = 'Guion sin título'

export function Editor({ id, navigate, onBack }: { id: string; navigate: (r: Route) => void; onBack: () => void }) {
  const { script, loading } = useScript(id)
  if (loading) return <Loading />
  if (!script) return <NotFound onBack={onBack} />
  return <EditorForm key={script.id} initial={script} navigate={navigate} onBack={onBack} />
}

function EditorForm({ initial, navigate, onBack }: { initial: Script; navigate: (r: Route) => void; onBack: () => void }) {
  const [title, setTitle] = useState(initial.title)
  const [content, setContent] = useState(initial.content)
  const [status, setStatus] = useState<'guardado' | 'guardando'>('guardado')
  const latest = useRef({ title, content })
  const dirty = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  latest.current = { title, content }

  const flush = async () => {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    await saveScript({
      ...initial,
      title: latest.current.title.trim() || DEFAULT_TITLE,
      content: latest.current.content,
      updatedAt: Date.now(),
    })
    setStatus('guardado')
  }

  const schedule = () => {
    dirty.current = true
    setStatus('guardando')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 500)
  }

  // Guardar al salir de la pantalla o al cerrar/ocultar la app.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
      void flush()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const back = async () => {
    const { title: t, content: c } = latest.current
    // Un guion nuevo que se dejó vacío no se guarda.
    if (!c.trim() && (!t.trim() || t.trim() === DEFAULT_TITLE)) {
      dirty.current = false
      window.clearTimeout(timer.current)
      await deleteScript(initial.id)
    } else {
      await flush()
    }
    onBack()
  }

  const go = async (name: 'prompter' | 'record') => {
    await flush()
    navigate({ name, id: initial.id })
  }

  const empty = !content.trim()

  return (
    <div className="app-bg flex h-dvh flex-col">
      <header className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <IconButton icon="back" label="Volver a mis guiones" onClick={back} />
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            schedule()
          }}
          onFocus={(e) => title === DEFAULT_TITLE && e.target.select()}
          placeholder="Título del guion"
          aria-label="Título del guion"
          className="min-h-12 min-w-0 flex-1 rounded-2xl bg-transparent px-3 text-xl font-bold outline-none focus:bg-white/5"
        />
      </header>

      <div className="flex items-center justify-between px-6 pb-2 text-xs text-white/50">
        <span>
          {countWords(content)} palabras · ~{estimateDuration(content)} leyendo
        </span>
        <span className={status === 'guardado' ? 'text-neon-cyan/80' : ''}>
          {status === 'guardado' ? '✓ Guardado' : 'Guardando…'}
        </span>
      </div>

      <textarea
        value={content}
        onChange={(e) => {
          setContent(e.target.value)
          schedule()
        }}
        placeholder="Escribe o pega aquí tu guion…"
        aria-label="Texto del guion"
        autoFocus={!initial.content}
        className="mx-3 min-h-0 flex-1 resize-none rounded-3xl border border-white/10 bg-card/70 p-4 text-lg leading-relaxed text-white outline-none placeholder:text-white/30 focus:border-neon-purple/60 focus:shadow-[0_0_30px_-12px_var(--color-neon-purple)]"
      />

      <div className="grid grid-cols-2 gap-3 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button variant="primary" icon="play" disabled={empty} onClick={() => go('prompter')}>
          Teleprompter
        </Button>
        <Button variant="cyan" icon="camera" disabled={empty} onClick={() => go('record')}>
          Grabar
        </Button>
      </div>
    </div>
  )
}
