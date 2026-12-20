import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { speedToPxPerSec } from '../lib/settings'
import { tokenize } from '../lib/text'

export interface PrompterSurfaceProps {
  text: string
  fontSize: number
  lineHeight: number
  /** Margen lateral, % del ancho. */
  margin: number
  textColor: string
  /** Color de fondo (CSS). Puede ser semitransparente. */
  background: string
  speed: number
  mirrorX?: boolean
  mirrorY?: boolean
  /** Línea guía, % desde arriba de la superficie. */
  guide: number
  showGuide: boolean
  playing: boolean
  onTogglePlay: () => void
  onEnd?: () => void
  /** Modo "sigue mi voz": índice de la siguiente palabra a leer (null = desplazamiento automático). */
  speechCursor?: number | null
  /** Al deslizar a mano en modo voz, avisa qué palabra quedó en la línea guía. */
  onSeekWord?: (index: number) => void
  /** Cambiarlo regresa el texto al inicio. */
  resetKey?: number
  className?: string
}

const TAP_MOVE_TOLERANCE = 10

/** Texto del guion, dividido en palabras con su índice para el modo voz. */
const ScriptText = memo(function ScriptText({ text }: { text: string }) {
  const { paragraphs } = useMemo(() => tokenize(text), [text])
  return (
    <>
      {paragraphs.map((tokens, i) => (
        <p key={i} className="min-h-[1lh] whitespace-pre-wrap break-words">
          {tokens.map((t, j) =>
            t.index >= 0 ? (
              <span key={j} data-w={t.index}>
                {t.text}
              </span>
            ) : (
              t.text
            ),
          )}
        </p>
      ))}
    </>
  )
})

export function PrompterSurface(props: PrompterSurfaceProps) {
  const {
    text,
    fontSize,
    lineHeight,
    margin,
    textColor,
    background,
    mirrorX = false,
    mirrorY = false,
    guide,
    showGuide,
    playing,
    onTogglePlay,
    speechCursor = null,
    resetKey = 0,
    className = '',
  } = props

  const viewportRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const offset = useRef(0)
  const dragging = useRef(false)
  const target = useRef<number | null>(null)

  // Valores que cambian seguido: se leen desde refs para no reiniciar la animación.
  const live = useRef(props)
  live.current = props

  const maxOffset = useCallback(() => {
    const c = contentRef.current
    if (!c) return 0
    const lh = live.current.fontSize * live.current.lineHeight
    return Math.max(0, c.scrollHeight - lh)
  }, [])

  const apply = useCallback(() => {
    const v = viewportRef.current
    const c = contentRef.current
    if (!v || !c) return
    const lh = live.current.fontSize * live.current.lineHeight
    const guideY = (v.clientHeight * live.current.guide) / 100
    // La primera línea queda centrada sobre la línea guía cuando offset = 0.
    c.style.transform = `translate3d(0, ${guideY - lh / 2 - offset.current}px, 0)`
    const max = maxOffset()
    if (progressRef.current) {
      progressRef.current.style.transform = `scaleX(${max ? Math.min(1, offset.current / max) : 0})`
    }
  }, [maxOffset])

  const setOffset = useCallback(
    (v: number) => {
      offset.current = Math.max(0, Math.min(v, maxOffset()))
      apply()
    },
    [apply, maxOffset],
  )

  // Reiniciar al inicio.
  useLayoutEffect(() => {
    offset.current = 0
    target.current = null
    apply()
  }, [resetKey, apply])

  // Recalcular cuando cambian tamaños, letra o texto.
  useLayoutEffect(() => {
    setOffset(offset.current)
  }, [text, fontSize, lineHeight, margin, guide, setOffset])

  useEffect(() => {
    const v = viewportRef.current
    if (!v) return
    const ro = new ResizeObserver(() => setOffset(offset.current))
    ro.observe(v)
    return () => ro.disconnect()
  }, [setOffset])

  // Modo voz: mover el objetivo a la palabra que sigue y resaltar lo leído.
  const lastCursor = useRef(0)
  useEffect(() => {
    const c = contentRef.current
    if (!c) return
    if (speechCursor === null) {
      c.querySelectorAll('.word-read, .word-current').forEach((el) => el.classList.remove('word-read', 'word-current'))
      lastCursor.current = 0
      target.current = null
      return
    }
    const prev = lastCursor.current
    const from = Math.min(prev, speechCursor)
    const to = Math.max(prev, speechCursor)
    for (let i = Math.max(0, from - 1); i <= to; i++) {
      const el = c.querySelector<HTMLElement>(`[data-w="${i}"]`)
      if (!el) continue
      el.classList.toggle('word-read', i < speechCursor)
      el.classList.toggle('word-current', i === speechCursor)
    }
    lastCursor.current = speechCursor
    const el = c.querySelector<HTMLElement>(`[data-w="${speechCursor}"]`) ?? c.querySelector<HTMLElement>(`[data-w="${speechCursor - 1}"]`)
    if (el) target.current = el.offsetTop
  }, [speechCursor])

  // Bucle de animación.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const p = live.current
      if (!dragging.current) {
        if (p.speechCursor !== null && p.speechCursor !== undefined) {
          if (target.current !== null) {
            const diff = target.current - offset.current
            if (Math.abs(diff) > 0.5) setOffset(offset.current + diff * Math.min(1, dt * 5))
          }
        } else {
          const max = maxOffset()
          const next = offset.current + speedToPxPerSec(p.speed, p.fontSize) * dt
          setOffset(next)
          if (next >= max && max > 0) {
            p.onEnd?.()
            return
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, setOffset, maxOffset])

  // Toque = pausar/reanudar. Deslizar = mover el texto.
  const gesture = useRef<{ y: number; start: number; moved: boolean; id: number } | null>(null)

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    gesture.current = { y: e.clientY, start: offset.current, moved: false, id: e.pointerId }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dy = e.clientY - g.y
    if (!g.moved && Math.abs(dy) > TAP_MOVE_TOLERANCE) {
      g.moved = true
      dragging.current = true
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    if (g.moved) {
      // Con espejo vertical el texto se ve invertido: el gesto también se invierte.
      const dir = live.current.mirrorY ? 1 : -1
      setOffset(g.start + dy * dir)
    }
  }

  const seekToGuide = () => {
    const c = contentRef.current
    const cb = live.current.onSeekWord
    if (!c || !cb) return
    const spans = c.querySelectorAll<HTMLElement>('[data-w]')
    for (const s of spans) {
      if (s.offsetTop + s.offsetHeight / 2 >= offset.current) {
        target.current = s.offsetTop
        cb(Number(s.dataset.w))
        return
      }
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current
    gesture.current = null
    if (!g || g.id !== e.pointerId) return
    if (g.moved) {
      dragging.current = false
      if (live.current.speechCursor !== null && live.current.speechCursor !== undefined) seekToGuide()
    } else {
      onTogglePlay()
    }
  }

  const onPointerCancel = () => {
    gesture.current = null
    dragging.current = false
  }

  const onWheel = (e: React.WheelEvent) => {
    setOffset(offset.current + e.deltaY * (mirrorY ? -1 : 1))
  }

  const flip = `scale(${mirrorX ? -1 : 1}, ${mirrorY ? -1 : 1})`

  return (
    <div
      ref={viewportRef}
      className={`relative overflow-hidden select-none touch-none ${className}`}
      style={{ background }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onWheel={onWheel}
    >
      <div className="absolute inset-0" style={{ transform: flip }}>
        <div
          ref={contentRef}
          className="absolute inset-x-0 top-0 font-semibold will-change-transform"
          style={{
            fontSize,
            lineHeight,
            color: textColor,
            paddingLeft: `${margin}%`,
            paddingRight: `${margin}%`,
          }}
        >
          <ScriptText text={text || ' '} />
        </div>

        {showGuide && (
          <div className="pointer-events-none absolute inset-x-0" style={{ top: `${guide}%` }}>
            <div className="h-0.5 -translate-y-1/2 bg-gradient-to-r from-neon-purple via-neon-cyan/50 to-neon-purple opacity-70" />
            <div className="absolute top-0 left-0 size-0 -translate-y-1/2 border-y-[10px] border-l-[14px] border-y-transparent border-l-neon-cyan" />
            <div className="absolute top-0 right-0 size-0 -translate-y-1/2 border-y-[10px] border-r-[14px] border-y-transparent border-r-neon-cyan" />
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/5">
        <div
          ref={progressRef}
          className="h-full origin-left bg-gradient-to-r from-neon-purple to-neon-cyan"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </div>
  )
}
