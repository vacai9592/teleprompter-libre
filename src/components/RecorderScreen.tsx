import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cameraSupported, useCamera, type CameraPrefs } from '../hooks/useCamera'
import { formatTime, recorderSupported, useRecorder, type Recording } from '../hooks/useRecorder'
import { useScript } from '../hooks/useScript'
import { speechSupported, useSpeechFollow } from '../hooks/useSpeechFollow'
import { useWakeLock } from '../hooks/useWakeLock'
import { formatBadge, formatInfo, isLandscape, outputSize } from '../lib/formats'
import { downloadBlob } from '../lib/io'
import { useSettings } from '../lib/settings'
import { tokenize } from '../lib/text'
import { Countdown } from './Countdown'
import { FormatSheet } from './FormatPicker'
import { Loading, NotFound } from './NotFound'
import { PrompterSurface } from './PrompterSurface'
import { SettingsSheet } from './SettingsSheet'
import { Button, ConfirmDialog, Icon, IconButton, useToast } from './ui'

export function RecorderScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { script, loading } = useScript(id)
  const { settings: s, update } = useSettings()
  const toast = useToast()
  const camera = useCamera()
  const recorder = useRecorder(camera.stream)
  const videoRef = useRef<HTMLVideoElement>(null)

  const [playing, setPlaying] = useState(false)
  const [counting, setCounting] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [formatOpen, setFormatOpen] = useState(false)
  const portrait = usePortrait()

  const fmt = formatInfo(s.recFormat)
  const prefs: CameraPrefs = useMemo(
    () => ({
      orientation: isLandscape(s.recFormat) ? 'landscape' : fmt.ratio ? 'portrait' : 'auto',
      quality: s.recQuality,
    }),
    [s.recFormat, s.recQuality, fmt.ratio],
  )
  // Si cambias formato o calidad con la cámara abierta, se vuelve a pedir con el nuevo tamaño.
  const prefsKey = `${prefs.orientation}-${prefs.quality}`
  const lastKey = useRef(prefsKey)
  const startCamera = useCallback(() => {
    lastKey.current = prefsKey
    return camera.start(prefs)
  }, [camera, prefs, prefsKey])
  useEffect(() => {
    if (camera.status === 'lista' && !recorder.recording && lastKey.current !== prefsKey) {
      lastKey.current = prefsKey
      void camera.start(prefs)
    }
  }, [prefsKey, prefs, camera, recorder.recording])

  const words = useMemo(() => tokenize(script?.content ?? '').words, [script?.content])
  const voice = useSpeechFollow(words, voiceMode && playing, s.speechLang)

  useWakeLock(camera.status === 'lista')

  useEffect(() => {
    const v = videoRef.current
    if (v && camera.stream) {
      v.srcObject = camera.stream
      v.play().catch(() => {})
    }
  }, [camera.stream, recorder.result])

  useEffect(() => {
    if (recorder.error) toast(recorder.error)
  }, [recorder.error, toast])

  useEffect(() => {
    if (voice.error) toast(voice.error)
  }, [voice.error, toast])

  const beginRecording = useCallback(() => {
    setCounting(false)
    recorder.start({
      video: videoRef.current,
      size: outputSize(s.recFormat, s.recQuality),
      bitrate: s.recQuality >= 1080 ? 8_000_000 : 5_000_000,
    })
    setPlaying(true)
  }, [recorder, s.recFormat, s.recQuality])

  const onRecordButton = () => {
    if (recorder.recording) {
      recorder.stop()
      setPlaying(false)
    } else if (s.countdown) {
      setPlaying(false)
      setCounting(true)
    } else {
      beginRecording()
    }
  }

  const togglePlay = useCallback(() => {
    if (!counting) setPlaying((p) => !p)
  }, [counting])

  const restart = () => {
    setPlaying(false)
    setResetKey((k) => k + 1)
    voice.setCursor(0)
  }

  const handleBack = () => {
    if (recorder.recording) setConfirmExit(true)
    else onBack()
  }

  if (loading) return <Loading />
  if (!script) return <NotFound onBack={onBack} />

  /* ── 1. Antes de pedir permisos: explicar para qué ── */
  if (camera.status !== 'lista') {
    const blocked = cameraSupported()
    return (
      <div className="app-bg flex h-dvh flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <IconButton icon="back" label="Volver" onClick={onBack} />
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="clay mb-7 flex size-24 items-center justify-center rounded-[2rem] text-teal">
            <Icon name="camera" className="size-11" />
          </div>
          <h1 className="text-2xl font-extrabold">Vamos a grabarte</h1>
          <p className="mt-3 max-w-sm text-muted">
            Para grabar necesito usar tu <b className="text-ink">cámara frontal</b> y tu{' '}
            <b className="text-ink">micrófono</b>. Tu navegador te va a pedir permiso.
          </p>
          <p className="mt-2 max-w-sm text-sm text-muted/80">
            El video se queda en tu dispositivo: nada se sube a internet.
          </p>

          <button
            type="button"
            onClick={() => setFormatOpen(true)}
            className="clay-sm mt-6 flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-ink"
          >
            Formato: {formatBadge(s.recFormat, s.recQuality)}
            <span className="text-teal">Cambiar</span>
          </button>

          {(camera.error || blocked) && (
            <div className="clay-inset mt-6 max-w-sm rounded-2xl p-4 text-left" role="alert">
              <p className="font-bold text-[#a95656]">{(camera.error ?? blocked)!.title}</p>
              <p className="mt-1 text-sm text-muted">{(camera.error ?? blocked)!.detail}</p>
            </div>
          )}
          {!recorderSupported() && (
            <p className="mt-4 max-w-sm text-sm font-semibold text-[#9a7a3c]">
              Tu navegador no puede grabar video. Puedes usar el modo teleprompter, o actualizar Safari / Chrome.
            </p>
          )}
        </div>
        <Button
          variant="primary"
          icon="camera"
          className="min-h-14 w-full"
          disabled={camera.status === 'pidiendo' || !!blocked}
          onClick={startCamera}
        >
          {camera.status === 'pidiendo'
            ? 'Esperando permiso…'
            : camera.error
              ? 'Intentar de nuevo'
              : 'Permitir cámara y micrófono'}
        </Button>
        <FormatSheet open={formatOpen} onClose={() => setFormatOpen(false)} />
      </div>
    )
  }

  /* ── 3. Grabación terminada ── */
  if (recorder.result) {
    return <ResultView rec={recorder.result} onDiscard={recorder.discard} onBack={onBack} />
  }

  /* ── 2. Cámara en vivo con el guion arriba ── */
  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      {/* Encuadre exacto del formato elegido (lo que queda en el video). */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`relative overflow-hidden ${fmt.ratio && s.recFormat !== '9:16' ? 'rounded-[1.75rem]' : ''}`}
          style={
            fmt.ratio
              ? {
                  aspectRatio: `${fmt.ratio[0]} / ${fmt.ratio[1]}`,
                  width: `min(100vw, calc(100dvh * ${fmt.ratio[0]} / ${fmt.ratio[1]}))`,
                }
              : { width: '100%', height: '100%' }
          }
        >
          <video
            ref={videoRef}
            className={`absolute inset-0 size-full -scale-x-100 ${fmt.ratio ? 'object-cover' : 'object-contain'}`}
            playsInline
            muted
            autoPlay
          />
        </div>
      </div>

      {/* Guion cerca del lente */}
      <div className="absolute inset-x-0 top-0 pt-[env(safe-area-inset-top)]" style={{ height: `${s.overlayHeight}%` }}>
        <PrompterSurface
          className="size-full rounded-b-[2rem]"
          text={script.content || 'Este guion está vacío.'}
          fontSize={s.recorderFontSize}
          lineHeight={s.lineHeight}
          margin={s.margin}
          textColor="#ffffff"
          background={`rgb(28 36 49 / ${s.overlayOpacity})`}
          speed={s.speed}
          guide={35}
          showGuide={s.showGuide}
          playing={playing}
          onTogglePlay={togglePlay}
          onEnd={() => setPlaying(false)}
          speechCursor={voiceMode ? voice.cursor : null}
          onSeekWord={voice.setCursor}
          resetKey={resetKey}
        />
      </div>

      {recorder.recording && (
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: `calc(${s.overlayHeight}% + 0.75rem)` }}>
          <span className="frost flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-white tabular-nums">
            <span className="size-2.5 animate-pulse rounded-full bg-rose" />
            {formatTime(recorder.seconds)}
          </span>
        </div>
      )}

      {isLandscape(s.recFormat) && portrait && !recorder.recording && (
        <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: `calc(${s.overlayHeight}% + 0.75rem)` }}>
          <span className="frost rounded-full px-4 py-1.5 text-xs font-semibold text-white/90">
            Gira el celular para un 16:9 más grande y nítido
          </span>
        </div>
      )}

      {/* Controles abajo, al alcance del pulgar */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 via-night/40 to-transparent px-4 pt-12 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex h-10 items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFormatOpen(true)}
            disabled={recorder.recording}
            aria-label={`Formato del video: ${formatBadge(s.recFormat, s.recQuality)}. Cambiar`}
            className="frost flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold text-white disabled:opacity-50"
          >
            <span className="inline-block rounded-[3px] border-2 border-current" style={formatGlyph(fmt.ratio)} />
            {formatBadge(s.recFormat, s.recQuality)}
          </button>
          {voiceMode ? (
            <span className="truncate text-sm font-bold text-[#a9dadd]">
              {voice.listening ? '● Escuchando: lee a tu ritmo' : 'Sigue mi voz activado'}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <IconButton tone="dark" icon="minus" label="Más lento" className="size-10!" onClick={() => update({ speed: Math.max(1, s.speed - 1) })} />
              <span className="min-w-12 text-center text-xs font-semibold text-white/75">
                Vel. <b className="text-base text-white tabular-nums">{s.speed}</b>
              </span>
              <IconButton tone="dark" icon="plus" label="Más rápido" className="size-10!" onClick={() => update({ speed: Math.min(30, s.speed + 1) })} />
            </div>
          )}
        </div>
        <div className="flex items-center justify-between">
          <IconButton tone="dark" icon="back" label="Volver" onClick={handleBack} />
          <IconButton tone="dark" icon={playing ? 'pause' : 'play'} label={playing ? 'Pausar texto' : 'Mover texto'} onClick={togglePlay} />

          <button
            type="button"
            onClick={onRecordButton}
            aria-label={recorder.recording ? 'Detener grabación' : 'Empezar a grabar'}
            className="frost flex size-20 items-center justify-center rounded-full ring-4 ring-white/85 active:scale-95"
          >
            <span
              className={`clay-rose transition-all ${recorder.recording ? 'size-8 rounded-xl' : 'size-15 rounded-full'}`}
            />
          </button>

          {speechSupported() ? (
            <IconButton
              tone="dark"
              icon="mic"
              label={voiceMode ? 'Desactivar «Sigue mi voz»' : 'Activar «Sigue mi voz» (experimental)'}
              active={voiceMode}
              onClick={() => setVoiceMode((v) => !v)}
            />
          ) : (
            <IconButton tone="dark" icon="restart" label="Texto al inicio" onClick={restart} disabled={recorder.recording} />
          )}
          <IconButton
            tone="dark"
            icon="gear"
            label="Ajustes"
            onClick={() => {
              if (!recorder.recording) setPlaying(false)
              setSettingsOpen(true)
            }}
          />
        </div>
      </div>

      {counting && <Countdown onDone={beginRecording} />}
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} mode="recorder" recording={recorder.recording} />
      <FormatSheet open={formatOpen} onClose={() => setFormatOpen(false)} disabled={recorder.recording} />
      <ConfirmDialog
        open={confirmExit}
        title="¿Salir sin terminar?"
        message="Se está grabando. Si sales ahora, la grabación se pierde."
        confirmLabel="Salir"
        danger
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false)
          onBack()
        }}
      />
    </div>
  )
}

function ResultView({ rec, onDiscard, onBack }: { rec: Recording; onDiscard: () => void; onBack: () => void }) {
  const toast = useToast()
  const [saved, setSaved] = useState(false)
  const [dims, setDims] = useState(rec.width && rec.height ? `${rec.width}×${rec.height}` : '')
  const [confirm, setConfirm] = useState<null | 'otra' | 'salir'>(null)
  const file = useMemo(() => new File([rec.blob], rec.filename, { type: rec.mimeType }), [rec])
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  const mb = (rec.blob.size / 1024 / 1024).toFixed(1)

  const share = async () => {
    try {
      await navigator.share({ files: [file], title: 'Mi grabación' })
      setSaved(true)
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast('No se pudo compartir. Usa «Descargar».')
    }
  }

  const download = () => {
    downloadBlob(rec.blob, rec.filename)
    setSaved(true)
    toast('Descargando el video…')
  }

  const leave = (kind: 'otra' | 'salir') => {
    if (!saved) {
      setConfirm(kind)
      return
    }
    onDiscard()
    if (kind === 'salir') onBack()
  }

  return (
    <div className="app-bg flex h-dvh flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <h1 className="text-center text-xl font-extrabold">¡Listo! Revisa tu toma</h1>
      <p className="mb-3 text-center text-sm text-muted">
        {formatTime(rec.seconds)} · {dims ? `${dims} · ` : ''}
        {mb} MB · {rec.filename.split('.').pop()?.toUpperCase()}
      </p>
      <div className="clay min-h-0 flex-1 rounded-[1.75rem] p-2">
        <video
          src={rec.url}
          controls
          playsInline
          onLoadedMetadata={(e) => setDims(`${e.currentTarget.videoWidth}×${e.currentTarget.videoHeight}`)}
          className="size-full rounded-[1.4rem] bg-night object-contain"
        />
      </div>

      <div className="mt-5 grid gap-3">
        {canShare && (
          <Button variant="primary" icon="share" onClick={share}>
            Guardar en Fotos / Compartir
          </Button>
        )}
        <Button variant={canShare ? 'secondary' : 'primary'} icon="download" onClick={download}>
          Descargar video
        </Button>
        <div className="grid grid-cols-2 gap-3">
          <Button icon="restart" onClick={() => leave('otra')}>
            Grabar otra
          </Button>
          <Button variant="ghost" icon="back" onClick={() => leave('salir')}>
            Salir
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title="¿Descartar esta grabación?"
        message="Todavía no la has descargado ni compartido. Si continúas, se pierde."
        confirmLabel="Descartar"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const kind = confirm
          setConfirm(null)
          onDiscard()
          if (kind === 'salir') onBack()
        }}
      />
    </div>
  )
}

/** Icono pequeño con la proporción del formato, para el botón sobre la cámara. */
function formatGlyph(ratio: [number, number] | null) {
  const [w, h] = ratio ?? [3, 4]
  const k = 14 / Math.max(w, h)
  return { width: Math.max(6, w * k), height: Math.max(6, h * k), borderStyle: ratio ? 'solid' : 'dashed' } as const
}

/** true si la pantalla está en vertical (se actualiza al girar). */
function usePortrait() {
  const [portrait, setPortrait] = useState(() => window.matchMedia('(orientation: portrait)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)')
    const on = () => setPortrait(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return portrait
}
