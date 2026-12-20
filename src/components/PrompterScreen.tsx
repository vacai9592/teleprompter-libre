import { useCallback, useEffect, useMemo, useState } from 'react'
import { useScript } from '../hooks/useScript'
import { speechSupported, useSpeechFollow } from '../hooks/useSpeechFollow'
import { useWakeLock } from '../hooks/useWakeLock'
import { useSettings } from '../lib/settings'
import { tokenize } from '../lib/text'
import { Countdown } from './Countdown'
import { Loading, NotFound } from './NotFound'
import { PrompterSurface } from './PrompterSurface'
import { SettingsSheet } from './SettingsSheet'
import { IconButton, useToast } from './ui'

export function PrompterScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { script, loading } = useScript(id)
  const { settings: s, update } = useSettings()
  const toast = useToast()

  const [playing, setPlaying] = useState(false)
  const [counting, setCounting] = useState(false)
  const [started, setStarted] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)

  const words = useMemo(() => tokenize(script?.content ?? '').words, [script?.content])
  const voice = useSpeechFollow(words, voiceMode && playing, s.speechLang)

  useWakeLock(true)

  useEffect(() => {
    if (voice.error) toast(voice.error)
  }, [voice.error, toast])

  const begin = useCallback(() => {
    setCounting(false)
    setStarted(true)
    setPlaying(true)
  }, [])

  const togglePlay = useCallback(() => {
    if (counting) return
    if (playing) {
      setPlaying(false)
      return
    }
    if (!started && s.countdown) setCounting(true)
    else begin()
  }, [counting, playing, started, s.countdown, begin])

  const restart = () => {
    setPlaying(false)
    setStarted(false)
    setResetKey((k) => k + 1)
    voice.setCursor(0)
  }

  const onEnd = useCallback(() => {
    setPlaying(false)
    setStarted(false)
  }, [])

  // Teclado (computador o teclado bluetooth / control remoto).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowUp' || e.key === '+') update({ speed: Math.min(30, s.speed + 1) })
      else if (e.key === 'ArrowDown' || e.key === '-') update({ speed: Math.max(1, s.speed - 1) })
      else if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay, update, s.speed, settingsOpen, onBack])

  if (loading) return <Loading />
  if (!script) return <NotFound onBack={onBack} />

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: s.bgColor }}>
      <PrompterSurface
        className="flex-1 pt-[env(safe-area-inset-top)]"
        text={script.content || 'Este guion está vacío. Vuelve y escribe algo.'}
        fontSize={s.fontSize}
        lineHeight={s.lineHeight}
        margin={s.margin}
        textColor={s.textColor}
        background={s.bgColor}
        speed={s.speed}
        mirrorX={s.mirrorX}
        mirrorY={s.mirrorY}
        guide={s.guide}
        showGuide={s.showGuide}
        playing={playing}
        onTogglePlay={togglePlay}
        onEnd={onEnd}
        speechCursor={voiceMode ? voice.cursor : null}
        onSeekWord={voice.setCursor}
        resetKey={resetKey}
      />

      {!playing && !counting && (
        <div className="pointer-events-none absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] flex justify-center">
          <span className="rounded-full bg-black/60 px-4 py-2 text-sm text-white/80 backdrop-blur">
            {started ? 'En pausa · toca para seguir' : 'Toca el texto o ▶ para empezar'}
          </span>
        </div>
      )}

      <nav
        className={`border-t border-white/10 bg-ink/90 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur transition-opacity ${
          playing ? 'opacity-40' : 'opacity-100'
        }`}
        aria-label="Controles del teleprompter"
      >
        <div className="mb-2 flex h-11 items-center justify-center gap-3">
          {voiceMode ? (
            <span className="text-sm font-semibold text-neon-cyan">
              {voice.listening ? '● Escuchando: lee a tu ritmo' : playing ? 'Conectando micrófono…' : 'Sigue mi voz activado'}
            </span>
          ) : (
            <>
              <IconButton icon="minus" label="Más lento" className="size-10!" onClick={() => update({ speed: Math.max(1, s.speed - 1) })} />
              <span className="min-w-28 text-center text-sm text-white/70">
                Velocidad <b className="font-mono text-lg text-neon-cyan">{s.speed}</b>
              </span>
              <IconButton icon="plus" label="Más rápido" className="size-10!" onClick={() => update({ speed: Math.min(30, s.speed + 1) })} />
            </>
          )}
        </div>
        <div className="flex items-center justify-between">
          <IconButton icon="back" label="Volver" onClick={onBack} />
          <IconButton icon="restart" label="Volver al inicio" onClick={restart} />
          <IconButton
            icon={playing ? 'pause' : 'play'}
            label={playing ? 'Pausar' : 'Empezar'}
            size="lg"
            className="bg-gradient-to-br! from-neon-purple to-neon-cyan text-white shadow-[0_0_24px_-4px_var(--color-neon-purple)]"
            onClick={togglePlay}
          />
          {speechSupported() ? (
            <IconButton
              icon="mic"
              label={voiceMode ? 'Desactivar «Sigue mi voz»' : 'Activar «Sigue mi voz» (experimental)'}
              active={voiceMode}
              onClick={() => {
                setVoiceMode((v) => !v)
                toast(voiceMode ? 'Desplazamiento automático' : 'Sigue mi voz (experimental): el texto avanza mientras lees')
              }}
            />
          ) : (
            <span className="size-12" aria-hidden="true" />
          )}
          <IconButton
            icon="gear"
            label="Ajustes"
            onClick={() => {
              setPlaying(false)
              setSettingsOpen(true)
            }}
          />
        </div>
      </nav>

      {counting && <Countdown onDone={begin} />}
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} mode="prompter" />
    </div>
  )
}
