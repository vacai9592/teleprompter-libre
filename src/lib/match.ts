/* Emparejamiento de lo hablado con el guion (modo «sigue mi voz»). Sin dependencias para poder probarlo aparte. */

function similar(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  // Tolera plurales, conjugaciones cortas y errores del reconocedor.
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true
  return false
}

/**
 * Busca dónde va la lectura: compara las últimas palabras dichas con el guion
 * cerca de la posición actual y devuelve el índice de la siguiente palabra a leer.
 */
export function matchPosition(spoken: string[], words: string[], cursor: number): number | null {
  const tail = spoken.slice(-6)
  if (!tail.length) return null
  const from = Math.max(0, cursor - 4)
  const to = Math.min(words.length - 1, cursor + 40)
  let best = -1
  let bestScore = 0
  for (let j = from; j <= to; j++) {
    let score = 0
    for (let k = 0; k < tail.length && j - k >= 0; k++) {
      if (similar(tail[tail.length - 1 - k], words[j - k])) score += k === 0 ? 1.5 : 1
    }
    // A igual puntaje, la más cercana a donde vamos.
    if (score > bestScore || (score === bestScore && score > 0 && Math.abs(j - cursor) < Math.abs(best - cursor))) {
      best = j
      bestScore = score
    }
  }
  if (best < 0) return null
  // Una sola palabra coincidente solo cuenta si está muy cerca y no es una palabra corta.
  const minScore = best - cursor > 6 ? 3.5 : 2.5
  const lone = bestScore === 1.5 && words[best].length >= 5 && best - cursor <= 3 && best >= cursor - 1
  if (bestScore < minScore && !lone) return null
  return best + 1
}
