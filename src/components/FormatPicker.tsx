import { FORMATS, outputSize, type RecFormat, type RecQuality } from '../lib/formats'
import { useSettings } from '../lib/settings'
import { Segmented, Sheet } from './ui'

/** Rectángulo en miniatura con la proporción del formato. */
function Shape({ ratio }: { ratio: [number, number] | null }) {
  const box = 30
  const [w, h] = ratio ?? [3, 4]
  const k = box / Math.max(w, h)
  return (
    <span className="flex size-11 shrink-0 items-center justify-center">
      <span
        className={`rounded-[5px] border-2 ${ratio ? 'border-current' : 'border-dashed border-current'}`}
        style={{ width: w * k, height: h * k }}
      />
    </span>
  )
}

/** Formato y calidad del video. disabled = mientras se graba. */
export function FormatPicker({ disabled }: { disabled?: boolean }) {
  const { settings: s, update } = useSettings()

  return (
    <div>
      <div className="grid gap-2" role="radiogroup" aria-label="Formato del video">
        {FORMATS.map((f) => {
          const on = f.id === s.recFormat
          const size = outputSize(f.id, s.recQuality)
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => update({ recFormat: f.id as RecFormat })}
              className={`flex min-h-16 items-center gap-3 rounded-2xl px-3 text-left transition disabled:opacity-40 ${
                on ? 'clay-sm text-ink ring-2 ring-teal/70' : 'text-muted active:bg-black/5'
              }`}
            >
              <span className={on ? 'text-teal' : 'text-muted'}>
                <Shape ratio={f.ratio} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-ink">{f.label}</span>
                <span className="block truncate text-xs">{f.hint}</span>
              </span>
              <span className="text-xs font-semibold tabular-nums">
                {size ? `${size.width}×${size.height}` : 'cámara'}
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-5 mb-2 text-sm font-semibold text-ink/80">Calidad</p>
      <Segmented<RecQuality>
        value={s.recQuality}
        disabled={disabled}
        onChange={(v) => update({ recQuality: v })}
        options={[
          { value: 720, label: '720p · más liviano' },
          { value: 1080, label: '1080p · Full HD' },
        ]}
      />
    </div>
  )
}

export function FormatSheet({ open, onClose, disabled }: { open: boolean; onClose: () => void; disabled?: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} title="Formato del video">
      <FormatPicker disabled={disabled} />
      <p className="mt-4 text-xs text-muted">
        La vista previa muestra el encuadre exacto. Para 16:9, gira el celular y la imagen quedará más grande y nítida.
      </p>
    </Sheet>
  )
}
