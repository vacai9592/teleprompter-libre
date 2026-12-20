import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraStatus = 'idle' | 'pidiendo' | 'lista' | 'error'

export interface CameraError {
  title: string
  detail: string
}

function explain(err: unknown): CameraError {
  const name = err instanceof DOMException || err instanceof Error ? err.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return {
        title: 'No diste permiso a la cámara o al micrófono',
        detail:
          'Actívalos y vuelve a intentar. En iPhone: Ajustes › Safari › Cámara y Micrófono › Permitir (o toca "aA" en la barra de direcciones › Ajustes del sitio web). En Android: toca el candado junto a la dirección › Permisos.',
      }
    case 'NotFoundError':
    case 'OverconstrainedError':
      return {
        title: 'No encontré cámara o micrófono',
        detail: 'Revisa que tu dispositivo tenga cámara frontal y micrófono disponibles.',
      }
    case 'NotReadableError':
    case 'AbortError':
      return {
        title: 'La cámara está ocupada',
        detail: 'Cierra otras apps que estén usando la cámara (videollamadas, Instagram, etc.) y vuelve a intentar.',
      }
    default:
      return {
        title: 'No se pudo abrir la cámara',
        detail: err instanceof Error ? err.message : 'Error desconocido.',
      }
  }
}

export function cameraSupported(): CameraError | null {
  if (!window.isSecureContext) {
    return {
      title: 'Se necesita una conexión segura (https)',
      detail: 'El navegador solo deja usar la cámara en sitios con https o en localhost. Abre la app desde su dirección https.',
    }
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      title: 'Tu navegador no permite usar la cámara',
      detail: 'Prueba con Safari en iPhone o Chrome en Android, actualizados.',
    }
  }
  return null
}

export interface CameraPrefs {
  orientation: 'portrait' | 'landscape' | 'auto'
  quality: number
}

export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [error, setError] = useState<CameraError | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setStream(null)
    setStatus('idle')
  }, [])

  const start = useCallback(async (prefs?: CameraPrefs) => {
    const unsupported = cameraSupported()
    if (unsupported) {
      setError(unsupported)
      setStatus('error')
      return
    }
    setStatus((st) => (st === 'lista' ? st : 'pidiendo'))
    setError(null)
    // Algunos Android no abren la cámara dos veces: se suelta la anterior primero.
    streamRef.current?.getTracks().forEach((t) => t.stop())
    try {
      // Se pide la orientación del formato elegido; si es «auto», la del celular.
      const short = prefs?.quality ?? 1080
      const long = Math.round((short * 16) / 9)
      const landscape =
        prefs?.orientation === 'landscape' ||
        (prefs?.orientation !== 'portrait' && !window.matchMedia('(orientation: portrait)').matches)
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: landscape ? long : short },
          height: { ideal: landscape ? short : long },
          frameRate: { ideal: 30 },
        },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = s
      setStream(s)
      setStatus('lista')
    } catch (e) {
      setError(explain(e))
      setStatus('error')
    }
  }, [])

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), [])

  return { stream, status, error, start, stop }
}
