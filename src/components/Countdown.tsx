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
      className="fixed inset-0 z-40 flex items-center justify-center bg-night/45 backdrop-blur-[3px]"
      onClick={onDone}
      role="timer"
      aria-live="assertive"
    >
      <span
        key={n}
        className="frost flex size-[46vw] max-h-64 max-w-64 items-center justify-center rounded-full text-[26vw] leading-none font-black text-white animate-count sm:text-[9rem]"
      >
        {n}
      </span>
    </div>
  )
}
