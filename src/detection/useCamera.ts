import { useEffect, useRef, useState } from 'react'

export interface UseCameraOpts {
  videoRef: React.RefObject<HTMLVideoElement | null>
  enabled: boolean
}

export function useCamera({ videoRef, enabled }: UseCameraOpts) {
  const [error, setError] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    if (!enabled) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
        if (videoRef.current) videoRef.current.srcObject = null
      }
      setStreaming(false)
      return
    }

    let cancelled = false
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError('Camera API unavailable in this browser.')
          return
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
        setStreaming(true)
        setError(null)
      } catch (e) {
        const err = e as DOMException
        const msg =
          err.name === 'NotAllowedError'
            ? 'Camera access denied. Please allow it in browser settings.'
            : err.name === 'NotFoundError'
              ? 'No camera found on this device.'
              : `Could not start camera: ${err.message}`
        setError(msg)
      }
    }

    void start()
    return () => {
      cancelled = true
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
        if (videoRef.current) videoRef.current.srcObject = null
      }
      setStreaming(false)
    }
  }, [enabled, videoRef])

  return { error, streaming }
}
