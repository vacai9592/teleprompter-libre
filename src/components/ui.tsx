import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'

/* ───────────── Íconos (SVG en línea, sin dependencias) ───────────── */

const paths: Record<string, ReactNode> = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  camera: (
    <>
      <path d="M15 10l5-3v10l-5-3" />
      <rect x="3" y="6" width="12" height="12" rx="2.5" />
    </>
  ),
  restart: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4h4" />
    </>
  ),
  dots: (
    <>
      <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  download: <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14" />,
  upload: <path d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 20h14" />,
  share: (
    <>
      <path d="M12 3v12M12 3L8 7M12 3l4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4.5h6V7m-8 0l1 13h8l1-13" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  text: <path d="M4 6h16M4 12h16M4 18h10" />,
}

export type IconName = keyof typeof paths

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

/* ───────────── Botones ───────────── */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'cyan'

const variants: Record<Variant, string> = {
  primary: 'clay-navy text-white active:brightness-110',
  cyan: 'clay-teal text-white active:brightness-105',
  secondary: 'clay-sm text-ink active:brightness-95',
  ghost: 'text-muted active:bg-black/5',
  danger: 'clay-rose text-white active:brightness-105',
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: IconName
}

export function Button({ variant = 'secondary', icon, className = '', children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold transition select-none active:scale-[0.98] disabled:opacity-40 disabled:shadow-none ${variants[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="size-5" />}
      {children}
    </button>
  )
}

interface IconBtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  active?: boolean
  size?: 'md' | 'lg'
  /** light: sobre fondos claros (arcilla). dark: sobre cámara o teleprompter (vidrio). */
  tone?: 'light' | 'dark'
  /** Botón principal resaltado (relieve verde azulado). */
  accent?: boolean
}

export function IconButton({ icon, label, active, size = 'md', tone = 'light', accent, className = '', ...rest }: IconBtnProps) {
  const dims = size === 'lg' ? 'size-16' : 'size-12'
  const look = accent
    ? 'clay-teal text-white'
    : tone === 'dark'
      ? active
        ? 'bg-teal/85 text-white shadow-[inset_1px_1px_1px_rgb(255_255_255/0.3)]'
        : 'frost text-white/90'
      : active
        ? 'clay-teal text-white'
        : 'clay-sm text-ink'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full transition select-none active:scale-95 disabled:opacity-40 ${look} ${className}`}
      {...rest}
    >
      <Icon name={icon} className={size === 'lg' ? 'size-7' : 'size-[22px]'} />
    </button>
  )
}

/* ───────────── Panel inferior (bottom sheet) ───────────── */

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-night/40 backdrop-blur-[3px] animate-fade" onClick={onClose} />
      <div className="app-bg relative max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-[0_-10px_40px_rgb(28_36_49/0.25)] animate-sheet">
        <div className="clay-inset mx-auto mb-3 h-1.5 w-12 rounded-full" />
        {title && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="truncate text-lg font-extrabold">{title}</h2>
            <IconButton icon="close" label="Cerrar" onClick={onClose} className="size-10!" />
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export function SheetItem({
  icon,
  children,
  onClick,
  danger,
}: {
  icon: IconName
  children: ReactNode
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-4 rounded-2xl px-4 text-left text-base font-semibold transition active:bg-black/5 ${
        danger ? 'text-[#b55f5f]' : 'text-ink'
      }`}
    >
      <span className={`clay-sm flex size-9 items-center justify-center rounded-xl ${danger ? 'text-[#b55f5f]' : 'text-navy'}`}>
        <Icon name={icon} className="size-[18px]" />
      </span>
      {children}
    </button>
  )
}

/* ───────────── Confirmación ───────────── */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel}>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {message && <p className="mt-2 text-muted">{message}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button onClick={onCancel}>Cancelar</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  )
}

/* ───────────── Avisos flotantes (toasts) ───────────── */

const ToastCtx = createContext<(msg: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), 2800)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4"
        >
          <div className="clay rounded-2xl px-5 py-3 text-sm font-semibold text-ink animate-fade">{msg}</div>
        </div>
      )}
    </ToastCtx.Provider>
  )
}

export function useToast() {
  return useContext(ToastCtx)
}

/* ───────────── Controles de formulario ───────────── */

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  return (
    <label className="block py-2">
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-semibold text-ink/80">{label}</span>
        <span className="font-bold text-teal tabular-nums">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
      />
    </label>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between py-2 text-left"
    >
      <span className="font-semibold text-ink/80">{label}</span>
      <span className={`relative h-8 w-14 rounded-full transition ${checked ? 'clay-teal' : 'clay-inset'}`}>
        <span
          className={`absolute top-1 size-6 rounded-full bg-gradient-to-br from-white to-[#dfe5ec] shadow-[2px_2px_5px_rgb(100_115_135/0.45)] transition-all ${
            checked ? 'left-7' : 'left-1'
          }`}
        />
      </span>
    </button>
  )
}

/* ───────────── Selector segmentado ───────────── */

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  disabled?: boolean
}) {
  return (
    <div className="clay-inset flex rounded-2xl p-1" role="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`min-h-10 flex-1 rounded-xl px-3 text-sm font-bold transition disabled:opacity-40 ${
              on ? 'clay-sm text-ink' : 'text-muted'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
