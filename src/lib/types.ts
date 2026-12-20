import type { RecFormat, RecQuality } from './formats'

export interface Script {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
}

export type SpeechLang = 'es-CO' | 'es-ES'

export interface Settings {
  /** Tamaño de letra en px (modo teleprompter). */
  fontSize: number
  /** Tamaño de letra en px (texto sobre la cámara). */
  recorderFontSize: number
  /** Interlineado (multiplicador). */
  lineHeight: number
  /** Margen lateral en % del ancho. */
  margin: number
  textColor: string
  bgColor: string
  mirrorX: boolean
  mirrorY: boolean
  /** Velocidad 1–30. */
  speed: number
  /** Posición de la línea guía, % desde arriba (teleprompter). */
  guide: number
  showGuide: boolean
  countdown: boolean
  /** Alto del guion sobre la cámara, % de la pantalla. */
  overlayHeight: number
  /** Opacidad del fondo del guion sobre la cámara, 0–1. */
  overlayOpacity: number
  speechLang: SpeechLang
  /** Formato (proporción) del video grabado. */
  recFormat: RecFormat
  /** Calidad: lado corto del video en píxeles. */
  recQuality: RecQuality
}
