import { DEFAULT_SETTINGS, useSettings } from '../lib/settings'
import type { SpeechLang } from '../lib/types'
import { speechSupported } from '../hooks/useSpeechFollow'
import { Button, Sheet, Slider, Toggle } from './ui'

const PRESETS: { name: string; text: string; bg: string }[] = [
  { name: 'Clásico', text: '#ffffff', bg: '#000000' },
  { name: 'Amarillo', text: '#fde047', bg: '#000000' },
  { name: 'Cian', text: '#22d3ee', bg: '#07060d' },
  { name: 'Morado', text: '#f5f3ff', bg: '#2e1065' },
  { name: 'Papel', text: '#111111', bg: '#f5f5f4' },
]

export function SettingsSheet({
  open,
  onClose,
  mode,
}: {
  open: boolean
  onClose: () => void
  mode: 'prompter' | 'recorder'
}) {
  const { settings: s, update, reset } = useSettings()
  const isPrompter = mode === 'prompter'

  return (
    <Sheet open={open} onClose={onClose} title="Ajustes">
      <section>
        <h3 className="mb-1 text-xs font-bold tracking-widest text-neon-purple uppercase">Lectura</h3>
        <Slider label="Velocidad" value={s.speed} min={1} max={30} onChange={(v) => update({ speed: v })} />
        {isPrompter ? (
          <Slider
            label="Tamaño de letra"
            value={s.fontSize}
            min={20}
            max={120}
            format={(v) => `${v} px`}
            onChange={(v) => update({ fontSize: v })}
          />
        ) : (
          <Slider
            label="Tamaño de letra sobre la cámara"
            value={s.recorderFontSize}
            min={16}
            max={64}
            format={(v) => `${v} px`}
            onChange={(v) => update({ recorderFontSize: v })}
          />
        )}
        <Slider
          label="Interlineado"
          value={s.lineHeight}
          min={1}
          max={2.4}
          step={0.05}
          format={(v) => v.toFixed(2)}
          onChange={(v) => update({ lineHeight: v })}
        />
        <Slider
          label="Márgenes laterales"
          value={s.margin}
          min={0}
          max={30}
          format={(v) => `${v} %`}
          onChange={(v) => update({ margin: v })}
        />
      </section>

      {isPrompter ? (
        <section className="mt-5">
          <h3 className="mb-2 text-xs font-bold tracking-widest text-neon-purple uppercase">Colores</h3>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const on = p.text === s.textColor && p.bg === s.bgColor
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => update({ textColor: p.text, bgColor: p.bg })}
                  className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${on ? 'border-neon-cyan ring-1 ring-neon-cyan' : 'border-white/15'}`}
                  style={{ color: p.text, background: p.bg }}
                >
                  {p.name}
                </button>
              )
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="flex min-h-12 items-center justify-between rounded-xl bg-white/5 px-3 text-sm text-white/80">
              Texto
              <input
                type="color"
                value={s.textColor}
                onChange={(e) => update({ textColor: e.target.value })}
                className="size-9 cursor-pointer rounded-lg border-0 bg-transparent"
              />
            </label>
            <label className="flex min-h-12 items-center justify-between rounded-xl bg-white/5 px-3 text-sm text-white/80">
              Fondo
              <input
                type="color"
                value={s.bgColor}
                onChange={(e) => update({ bgColor: e.target.value })}
                className="size-9 cursor-pointer rounded-lg border-0 bg-transparent"
              />
            </label>
          </div>
        </section>
      ) : (
        <section className="mt-5">
          <h3 className="mb-1 text-xs font-bold tracking-widest text-neon-purple uppercase">Guion sobre la cámara</h3>
          <Slider
            label="Alto del recuadro"
            value={s.overlayHeight}
            min={20}
            max={70}
            format={(v) => `${v} %`}
            onChange={(v) => update({ overlayHeight: v })}
          />
          <Slider
            label="Oscuridad del fondo"
            value={Math.round(s.overlayOpacity * 100)}
            min={0}
            max={95}
            step={5}
            format={(v) => `${v} %`}
            onChange={(v) => update({ overlayOpacity: v / 100 })}
          />
        </section>
      )}

      <section className="mt-5">
        <h3 className="mb-1 text-xs font-bold tracking-widest text-neon-purple uppercase">Opciones</h3>
        {isPrompter && (
          <>
            <Toggle label="Espejo horizontal" checked={s.mirrorX} onChange={(v) => update({ mirrorX: v })} />
            <Toggle label="Espejo vertical" checked={s.mirrorY} onChange={(v) => update({ mirrorY: v })} />
          </>
        )}
        <Toggle label="Línea guía" checked={s.showGuide} onChange={(v) => update({ showGuide: v })} />
        {isPrompter && s.showGuide && (
          <Slider
            label="Posición de la línea guía"
            value={s.guide}
            min={10}
            max={70}
            format={(v) => `${v} %`}
            onChange={(v) => update({ guide: v })}
          />
        )}
        <Toggle
          label="Cuenta regresiva de 3 segundos"
          checked={s.countdown}
          onChange={(v) => update({ countdown: v })}
        />
        {speechSupported() && (
          <label className="flex min-h-12 items-center justify-between py-2">
            <span className="text-white/80">Idioma de «Sigue mi voz»</span>
            <select
              value={s.speechLang}
              onChange={(e) => update({ speechLang: e.target.value as SpeechLang })}
              className="min-h-11 rounded-xl border border-white/15 bg-card px-3 text-white"
            >
              <option value="es-CO">Español (Colombia)</option>
              <option value="es-ES">Español (España)</option>
            </select>
          </label>
        )}
      </section>

      <Button
        className="mt-6 w-full"
        variant="ghost"
        icon="restart"
        onClick={reset}
        disabled={JSON.stringify(s) === JSON.stringify(DEFAULT_SETTINGS)}
      >
        Restablecer ajustes
      </Button>
    </Sheet>
  )
}
