import { useCallback, useEffect, useRef, useState } from 'react'

const CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]

export function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  return CANDIDATES.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? ''
}

export function recorderSupported(): boolean {
  return typeof MediaRecorder !== 'undefined'
}

export interface Recording {
  blob: Blob
  url: string
  filename: string
  mimeType: string
  seconds: number
  /** Tamaño del video guardado, si se conoce. */
  width?: number
  height?: number
}

export interface RecordOptions {
  /** Elemento <video> con la cámara en vivo (fuente para recortar). */
  video: HTMLVideoElement | null
  /** Tamaño final; null = grabar la cámara tal cual. */
  size: { width: number; height: number } | null
  /** Bits por segundo del video. */
  bitrate: number
}

export function canCrop(): boolean {
  return typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype
}

/**
 * Dibuja la cámara recortada («cover», centrada) en un lienzo del tamaño pedido y
 * devuelve un stream de ese lienzo con el audio original. Así el archivo sale
 * exactamente en 9:16, 4:5, 1:1 o 16:9 sin importar lo que entregue la cámara.
 */
function croppedStream(src: MediaStream, video: HTMLVideoElement, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })!
  ctx.imageSmoothingQuality = 'high'
  let alive = true
  let raf = 0

  const draw = () => {
    const vw = video.videoWidth
    const vh = video.videoHeight
    if (vw && vh) {
      const scale = Math.max(width / vw, height / vh)
      const sw = width / scale
      const sh = height / scale
      ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, width, height)
    }
  }
  const v = video as HTMLVideoElement & {
    requestVideoFrameCallback?: (cb: () => void) => number
    cancelVideoFrameCallback?: (id: number) => void
  }
  const loop = () => {
    if (!alive) return
    draw()
    raf = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop)
  }
  draw()
  loop()

  const canvasStream = canvas.captureStream(30)
  const out = new MediaStream([...canvasStream.getVideoTracks(), ...src.getAudioTracks()])
  return {
    stream: out,
    stop() {
      alive = false
      if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(raf)
      else cancelAnimationFrame(raf)
      canvasStream.getTracks().forEach((t) => t.stop())
    },
  }
}

function fileName(ext: string): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `grabacion-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`
}

export function useRecorder(stream: MediaStream | null) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [result, setResult] = useState<Recording | null>(null)
  const [error, setError] = useState<string | null>(null)
  const recRef = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const cropRef = useRef<{ stop: () => void } | null>(null)

  const start = useCallback((opts?: RecordOptions) => {
    if (!stream) return
    setError(null)
    chunks.current = []
    const mimeType = pickMimeType()

    let source = stream
    let size: { width: number; height: number } | undefined
    cropRef.current?.stop()
    cropRef.current = null
    if (opts?.size && opts.video && canCrop()) {
      try {
        const c = croppedStream(stream, opts.video, opts.size.width, opts.size.height)
        cropRef.current = c
        source = c.stream
        size = opts.size
      } catch {
        source = stream // si el recorte falla, se graba la cámara tal cual
      }
    }

    let rec: MediaRecorder
    try {
      rec = new MediaRecorder(source, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: opts?.bitrate ?? 6_000_000,
        audioBitsPerSecond: 128_000,
      })
    } catch {
      try {
        rec = new MediaRecorder(source)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Tu navegador no puede grabar video.')
        return
      }
    }
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.current.push(e.data)
    }
    rec.onstop = () => {
      window.clearInterval(timer.current)
      cropRef.current?.stop()
      cropRef.current = null
      const type = rec.mimeType || mimeType || 'video/webm'
      const blob = new Blob(chunks.current, { type })
      const ext = type.includes('mp4') ? 'mp4' : 'webm'
      const secs = Math.round((Date.now() - startedAt.current) / 1000)
      setResult({ blob, url: URL.createObjectURL(blob), filename: fileName(ext), mimeType: type, seconds: secs, ...size })
      setRecording(false)
    }
    rec.onerror = () => setError('La grabación se interrumpió.')
    rec.start(1000)
    recRef.current = rec
    startedAt.current = Date.now()
    setSeconds(0)
    setRecording(true)
    timer.current = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt.current) / 1000))
    }, 250)
  }, [stream])

  const stop = useCallback(() => {
    const rec = recRef.current
    if (rec && rec.state !== 'inactive') rec.stop()
  }, [])

  const discard = useCallback(() => {
    setResult((r) => {
      if (r) URL.revokeObjectURL(r.url)
      return null
    })
  }, [])

  useEffect(
    () => () => {
      window.clearInterval(timer.current)
      cropRef.current?.stop()
      const rec = recRef.current
      if (rec && rec.state !== 'inactive') {
        rec.onstop = null
        rec.stop()
      }
    },
    [],
  )

  return { recording, seconds, result, error, start, stop, discard }
}

export function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
