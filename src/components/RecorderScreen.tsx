import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cameraSupported, useCamera } from '../hooks/useCamera'
import { formatTime, recorderSupported, useRecorder, type Recording } from '../hooks/useRecorder'
import { useScript } from '../hooks/useScript'
import { speechSupported, useSpeechFollow } from '../hooks/useSpeechFollow'
import { useWakeLock } from '../hooks/useWakeLock'
import { downloadBlob } from '../lib/io'
import { useSettings } from '../lib/settings'
import { tokenize } from '../lib/text'
import { Countdown } from './Countdown'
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
    recorder.start()
    setPlaying(true)
  }, [recorder])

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
          <div className="mb-6 flex size-24 items-center justify-center rounded-full bg-neon-purple/15 text-neon-cyan ring-1 ring-neon-purple/40 shadow-[0_0_40px_-8px_var(--color-neon-purple)]">
            <Icon name="camera" className="size-11" />
          </div>
          <h1 className="text-2xl font-bold">Vamos a grabarte</h1>
          <p className="mt-3 max-w-sm text-white/70">
            Para grabar necesito usar tu <b className="text-white">cámara frontal</b> y tu{' '}
            <b className="text-white">micrófono</b>. Tu navegador te va a pedir permiso.
          </p>
          <p className="mt-2 max-w-sm text-sm text-white/50">
            El video se queda en tu dispositivo: nada se sube a internet.
          </p>

          {(camera.error || blocked) && (
            <div className="mt-6 max-w-sm rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-left" role="alert">
              <p className="font-semibold text-red-300">{(camera.error ?? blocked)!.title}</p>
              <p className="mt-1 text-sm text-white/70">{(camera.error ?? blocked)!.detail}</p>
            </div>
          )}
          {!recorderSupported() && (
            <p className="mt-4 max-w-sm text-sm text-amber-300">
              Tu navegador no puede grabar video. Puedes usar el modo teleprompter, o actualizar Safari / Chrome.
            </p>
          )}
        </div>
        <Button
          variant="primary"
          icon="camera"
          className="w-full"
          disabled={camera.status === 'pidiendo' || !!blocked}
          onClick={camera.start}
        >
          {camera.status === 'pidiendo'
            ? 'Esperando permiso…'
            : camera.error
              ? 'Intentar de nuevo'
              : 'Permitir cámara y micrófono'}
        </Button>
      </div>
    )
  }

  /* ── 3. Grabación terminada ── */
  if (recorder.result) {
    return <ResultView rec={recorder.result} onDiscard={recorder.discard} onBack={onBack} />
  }

  /* ── 2. Cámara en vivo con el guion arriba ── */
  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <video
        ref={videoRef}
        className="absolute inset-0 size-full -scale-x-100 object-cover"
        playsInline
        muted
        autoPlay
      />

      {/* Guion cerca del lente */}
      <div className="absolute inset-x-0 top-0 pt-[env(safe-area-inset-top)]" style={{ height: `${s.overlayHeight}%` }}>
        <PrompterSurface
          className="size-full rounded-b-3xl"
          text={script.content || 'Este guion está vacío.'}
          fontSize={s.recorderFontSize}
          lineHeight={s.lineHeight}
          margin={s.margin}
          textColor="#ffffff"
          background={`rgb(0 0 0 / ${s.overlayOpacity})`}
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
          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-1.5 font-mono text-sm backdrop-blur">
            <span className="size-2.5 animate-pulse rounded-full bg-red-500" />
            {formatTime(recorder.seconds)}
          </span>
        </div>
      )}

      {/* Controles abajo, al alcance del pulgar */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex h-10 items-center justify-center gap-3">
          {voiceMode ? (
            <span className="text-sm font-semibold text-neon-cyan">
              {voice.listening ? '● Escuchando: lee a tu ritmo' : 'Sigue mi voz activado'}
            </span>
          ) : (
            <>
              <IconButton icon="minus" label="Más lento" className="size-10!" onClick={() => update({ speed: Math.max(1, s.speed - 1) })} />
              <span className="min-w-28 text-center text-sm text-white/80">
                Velocidad <b className="font-mono text-lg text-neon-cyan">{s.speed}</b>
              </span>
              <IconButton icon="plus" label="Más rápido" className="size-10!" onClick={() => update({ speed: Math.min(30, s.speed + 1) })} />
            </>
          )}
        </div>
        <div className="flex items-center justify-between">
          <IconButton icon="back" label="Volver" onClick={handleBack} />
          <IconButton icon={playing ? 'pause' : 'play'} label={playing ? 'Pausar texto' : 'Mover texto'} onClick={togglePlay} />

          <button
            type="button"
            onClick={onRecordButton}
            aria-label={recorder.recording ? 'Detener grabación' : 'Empezar a grabar'}
            className="flex size-20 items-center justify-center rounded-full border-4 border-white/90 shadow-[0_0_30px_-6px_rgb(239_68_68)] active:scale-95"
          >
            <span
              className={`bg-red-500 transition-all ${recorder.recording ? 'size-8 rounded-lg' : 'size-15 rounded-full'}`}
            />
          </button>

          {speechSupported() ? (
            <IconButton
              icon="mic"
              label={voiceMode ? 'Desactivar «Sigue mi voz»' : 'Activar «Sigue mi voz» (experimental)'}
              active={voiceMode}
              onClick={() => setVoiceMode((v) => !v)}
            />
          ) : (
            <IconButton icon="restart" label="Texto al inicio" onClick={restart} disabled={recorder.recording} />
          )}
          <IconButton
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
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} mode="recorder" />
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
      <h1 className="text-center text-xl font-bold">¡Listo! Revisa tu toma</h1>
      <p className="mb-3 text-center text-sm text-white/60">
        {formatTime(rec.seconds)} · {mb} MB · {rec.filename.split('.').pop()?.toUpperCase()}
      </p>
      <video src={rec.url} controls playsInline className="min-h-0 w-full flex-1 rounded-2xl bg-black object-contain" />

      <div className="mt-4 grid gap-3">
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
