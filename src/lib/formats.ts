export type RecFormat = '9:16' | '4:5' | '1:1' | '16:9' | 'cam'
export type RecQuality = 720 | 1080

export interface FormatInfo {
  id: RecFormat
  label: string
  hint: string
  /** Proporción ancho:alto. null = la que entregue la cámara. */
  ratio: [number, number] | null
}

export const FORMATS: FormatInfo[] = [
  { id: '9:16', label: 'Vertical 9:16', hint: 'Reels, TikTok, Historias, Shorts', ratio: [9, 16] },
  { id: '4:5', label: 'Vertical 4:5', hint: 'Publicación del feed de Instagram', ratio: [4, 5] },
  { id: '1:1', label: 'Cuadrado 1:1', hint: 'Feed, anuncios, LinkedIn', ratio: [1, 1] },
  { id: '16:9', label: 'Horizontal 16:9', hint: 'YouTube, presentaciones, web', ratio: [16, 9] },
  { id: 'cam', label: 'Original', hint: 'Lo que entregue la cámara, sin recortar', ratio: null },
]

export function formatInfo(id: RecFormat): FormatInfo {
  return FORMATS.find((f) => f.id === id) ?? FORMATS[0]
}

/** Tamaño final del video en píxeles (el lado corto es la calidad). null = sin recorte. */
export function outputSize(id: RecFormat, quality: RecQuality): { width: number; height: number } | null {
  const r = formatInfo(id).ratio
  if (!r) return null
  const [w, h] = r
  const even = (n: number) => Math.round(n / 2) * 2
  return w <= h
    ? { width: quality, height: even((quality * h) / w) }
    : { width: even((quality * w) / h), height: quality }
}

export function isLandscape(id: RecFormat): boolean {
  const r = formatInfo(id).ratio
  return !!r && r[0] > r[1]
}

export function formatBadge(id: RecFormat, quality: RecQuality): string {
  return `${id === 'cam' ? 'Original' : id} · ${quality}p`
}
