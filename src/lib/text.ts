/** Palabras por minuto de lectura en voz alta (promedio en español). */
export const WPM = 150

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g)
  return m ? m.length : 0
}

export function estimateDuration(text: string): string {
  const secs = Math.round((countWords(text) / WPM) * 60)
  if (secs < 60) return `${secs} s`
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return s ? `${m} min ${s} s` : `${m} min`
}

/** Minúsculas, sin tildes ni puntuación: para comparar lo hablado con el guion. */
export function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ]/g, '')
}

export interface Token {
  /** Texto tal como se muestra. */
  text: string
  /** Índice de palabra (solo palabras, no espacios). -1 para separadores. */
  index: number
}

/** Divide el guion en párrafos y palabras, conservando espacios. */
export function tokenize(text: string): { paragraphs: Token[][]; words: string[] } {
  const words: string[] = []
  const paragraphs = text.split(/\n/).map((line) => {
    const parts = line.split(/(\s+)/).filter((p) => p.length > 0)
    return parts.map((p): Token => {
      if (/^\s+$/.test(p)) return { text: p, index: -1 }
      words.push(normalizeWord(p))
      return { text: p, index: words.length - 1 }
    })
  })
  return { paragraphs, words }
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function slugify(s: string): string {
  return (
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 60) || 'guion'
  )
}
