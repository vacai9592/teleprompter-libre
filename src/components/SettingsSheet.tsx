import { DEFAULT_SETTINGS, useSettings } from '../lib/settings'
import type { SpeechLang } from '../lib/types'
import { speechSupported } from '../hooks/useSpeechFollow'
import { FormatPicker } from './FormatPicker'
import { Button, Sheet, Slider, Toggle } from './ui'

const PRESETS: { name: string; text: string; bg: string }[] = [
  { name: 'Noche', text: '#f4f6f9', bg: '#1c2431' },
  { name: 'Clásico', text: '#ffffff', bg: '#000000' },
  { name: 'Ámbar', text: '#f3dfa6', bg: '#1f2026' },
  { name: 'Salvia', text: '#e8f1ee', bg: '#2f4544' },
  { name: 'Papel', text: '#2b3748', bg: '#eef1f4' },
]

export function SettingsSheet({
  open,
  onClose,
  mode,
  recording,
}: {
  open: boolean
  onClose: () => void
  mode: 'prompter' | 'recorder'
  recording?: boolean
}) {
  const { settings: s, update, reset } = useSettings()
  const isPrompter = mode === 'prompter'

  return (
    <Sheet open={open} onClose={onClose} title="Ajustes">
      {!isPrompter && (
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-extrabold tracking-[0.18em] text-teal uppercase">Video</h3>
          <FormatPicker disabled={recording} />
        </section>
      )}
      <section>
        <h3 className="mb-1 text-xs font-extrabold tracking-[0.18em] text-teal uppercase">Lectura</h3>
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
          <h3 className="mb-2 text-xs font-extrabold tracking-[0.18em] text-teal uppercase">Colores</h3>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const on = p.text === s.textColor && p.bg === s.bgColor
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => update({ textColor: p.text, bgColor: p.bg })}
                  className={`min-h-11 rounded-xl px-3 text-sm font-bold shadow-[3px_3px_8px_rgb(140_152_170/0.5),-2px_-2px_6px_rgb(255_255_255/0.8)] ${on ? 'ring-2 ring-teal ring-offset-2 ring-offset-base' : ''}`}
                  style={{ color: p.text, background: p.bg }}
                >
                  {p.name}
                </button>
              )
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="clay-inset flex min-h-12 items-center justify-between rounded-xl px-3 text-sm font-semibold text-ink/80">
              Texto
              <input
                type="color"
                value={s.textColor}
                onChange={(e) => update({ textColor: e.target.value })}
                className="size-9 cursor-pointer rounded-lg border-0 bg-transparent"
              />
            </label>
            <label className="clay-inset flex min-h-12 items-center justify-between rounded-xl px-3 text-sm font-semibold text-ink/80">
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
          <h3 className="mb-1 text-xs font-extrabold tracking-[0.18em] text-teal uppercase">Guion sobre la cámara</h3>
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
        <h3 className="mb-1 text-xs font-extrabold tracking-[0.18em] text-teal uppercase">Opciones</h3>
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
            <span className="font-semibold text-ink/80">Idioma de «Sigue mi voz»</span>
            <select
              value={s.speechLang}
              onChange={(e) => update({ speechLang: e.target.value as SpeechLang })}
              className="clay-sm min-h-11 rounded-xl px-3 font-semibold text-ink"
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
