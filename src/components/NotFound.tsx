import { Button } from './ui'

export function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="app-bg flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-lg font-semibold text-ink/80">No encontré ese guion. Puede que lo hayas borrado.</p>
      <Button variant="primary" icon="back" onClick={onBack}>
        Volver a mis guiones
      </Button>
    </div>
  )
}

export function Loading() {
  return <div className="app-bg h-dvh" aria-busy="true" />
}
