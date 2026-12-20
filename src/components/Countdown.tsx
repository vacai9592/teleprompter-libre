import { useEffect, useState } from 'react'

/** Cuenta regresiva 3·2·1. Llama onDone al terminar; tocar la omite. */
export function Countdown({ seconds = 3, onDone }: { seconds?: number; onDone: () => void }) {
  const [n, setN] = useState(seconds)

  useEffect(() => {
    if (n <= 0) {
      onDone()
      return
    }
    const t = window.setTimeout(() => setN((v) => v - 1), 1000)
    return () => window.clearTimeout(t)
  }, [n, onDone])

  if (n <= 0) return null
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onDone}
      role="timer"
      aria-live="assertive"
    >
      <span
        key={n}
        className="neon-text text-[38vw] leading-none font-black animate-count sm:text-[12rem]"
        style={{ filter: 'drop-shadow(0 0 30px rgb(168 85 247 / 0.7))' }}
      >
        {n}
      </span>
    </div>
  )
}
