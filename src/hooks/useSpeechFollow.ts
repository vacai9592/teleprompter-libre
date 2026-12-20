import { useCallback, useEffect, useRef, useState } from 'react'
import { matchPosition } from '../lib/match'
import { normalizeWord } from '../lib/text'

/* Tipos mínimos de Web Speech API (no vienen en lib.dom de TypeScript). */
interface SRAlternative {
  transcript: string
}
interface SRResult {
  readonly length: number
  [i: number]: SRAlternative
}
interface SREvent {
  resultIndex: number
  results: { readonly length: number; [i: number]: SRResult }
}
interface SRErrorEvent {
  error: string
}
interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: SREvent) => void) | null
  onerror: ((e: SRErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SRCtor = new () => SpeechRecognitionLike

function getCtor(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && getCtor() !== null
}

export function useSpeechFollow(words: string[], active: boolean, lang: string) {
  const [cursor, setCursorState] = useState(0)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cursorRef = useRef(0)
  const wordsRef = useRef(words)
  const activeRef = useRef(active)
  const recRef = useRef<SpeechRecognitionLike | null>(null)

  wordsRef.current = words
  activeRef.current = active

  const setCursor = useCallback((n: number) => {
    const v = Math.max(0, Math.min(n, wordsRef.current.length))
    cursorRef.current = v
    setCursorState(v)
  }, [])

  useEffect(() => {
    const Ctor = getCtor()
    if (!active || !Ctor) return
    let stopped = false
    let restartTimer: number | undefined

    const startRec = () => {
      const rec = new Ctor()
      rec.lang = lang
      rec.continuous = true
      rec.interimResults = true
      rec.maxAlternatives = 1
      rec.onresult = (e) => {
        let text = ''
        for (let i = e.resultIndex; i < e.results.length; i++) text += ' ' + e.results[i][0].transcript
        const spoken = text.split(/\s+/).map(normalizeWord).filter(Boolean)
        const next = matchPosition(spoken, wordsRef.current, cursorRef.current)
        if (next !== null && next > cursorRef.current) setCursor(next)
      }
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          stopped = true
          setError('No hay permiso para usar el micrófono con el reconocimiento de voz.')
        } else if (e.error === 'network') {
          setError('El reconocimiento de voz necesita internet en este navegador.')
        }
      }
      rec.onend = () => {
        setListening(false)
        // Chrome corta tras un silencio: se reinicia mientras siga activo.
        if (!stopped && activeRef.current) {
          restartTimer = window.setTimeout(startRec, 250)
        }
      }
      try {
        rec.start()
        recRef.current = rec
        setListening(true)
        setError(null)
      } catch {
        restartTimer = window.setTimeout(startRec, 500)
      }
    }

    startRec()
    return () => {
      stopped = true
      window.clearTimeout(restartTimer)
      const rec = recRef.current
      if (rec) {
        rec.onend = null
        rec.onresult = null
        try {
          rec.abort()
        } catch {
          /* ya estaba detenido */
        }
      }
      recRef.current = null
      setListening(false)
    }
  }, [active, lang, setCursor])

  return { cursor, setCursor, listening, error }
}
