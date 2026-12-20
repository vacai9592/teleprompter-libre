import { useCallback, useEffect, useState } from 'react'
import type { Settings } from './types'

const KEY = 'teleprompter-libre:ajustes'

export const DEFAULT_SETTINGS: Settings = {
  fontSize: 44,
  recorderFontSize: 28,
  lineHeight: 1.45,
  margin: 6,
  textColor: '#f4f6f9',
  bgColor: '#1c2431',
  mirrorX: false,
  mirrorY: false,
  speed: 10,
  guide: 30,
  showGuide: true,
  countdown: true,
  overlayHeight: 38,
  overlayOpacity: 0.55,
  speechLang: 'es-CO',
  recFormat: '9:16',
  recQuality: 1080,
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    /* ajustes dañados: se usan los de fábrica */
  }
  return DEFAULT_SETTINGS
}

const listeners = new Set<(s: Settings) => void>()
let current = load()

export function useSettings() {
  const [settings, setLocal] = useState<Settings>(current)

  useEffect(() => {
    listeners.add(setLocal)
    return () => {
      listeners.delete(setLocal)
    }
  }, [])

  const update = useCallback((patch: Partial<Settings>) => {
    current = { ...current, ...patch }
    try {
      localStorage.setItem(KEY, JSON.stringify(current))
    } catch {
      /* almacenamiento lleno o bloqueado */
    }
    listeners.forEach((l) => l(current))
  }, [])

  const reset = useCallback(() => update(DEFAULT_SETTINGS), [update])

  return { settings, update, reset }
}

/** Velocidad 1–30 → píxeles por segundo, proporcional al tamaño de letra. */
export function speedToPxPerSec(speed: number, fontSize: number): number {
  return speed * fontSize * 0.09
}
