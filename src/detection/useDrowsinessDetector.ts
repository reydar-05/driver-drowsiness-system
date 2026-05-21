import { useCallback, useEffect, useRef, useState } from 'react'
import * as faceapi from 'face-api.js'
import { useAppStore, type EyeState } from '../store/appStore'
import { classifyEAR, eyeAspectRatio } from './ear'

const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models'

export interface DetectionMetrics {
  ear: number
  eyeState: EyeState
  fps: number
  blinkRate: number
  fatigueScore: number
  facePresent: boolean
  perclos: number
  headPitch: number
  closedDurSec: number
  drowsyThresholdSec: number
}

export interface DetectorHookOpts {
  videoRef: React.RefObject<HTMLVideoElement | null>
  overlayRef?: React.RefObject<HTMLCanvasElement | null>
  enabled: boolean
  onAlert?: (reason: string, severity: 'low' | 'medium' | 'high') => void
}

export function useDrowsinessDetector({
  videoRef,
  overlayRef,
  enabled,
  onAlert,
}: DetectorHookOpts) {
  const settings = useAppStore((s) => s.settings)
  const setModelsReady = useAppStore((s) => s.setModelsReady)
  const modelsReady = useAppStore((s) => s.modelsReady)
  const pushSample = useAppStore((s) => s.pushSample)
  const incrementBlink = useAppStore((s) => s.incrementBlink)

  const [metrics, setMetrics] = useState<DetectionMetrics>({
    ear: 1,
    eyeState: 'unknown',
    fps: 0,
    blinkRate: 0,
    fatigueScore: 0,
    facePresent: false,
    perclos: 0,
    headPitch: 0,
    closedDurSec: 0,
    drowsyThresholdSec: settings.drowsyClosureSec,
  })
  const [error, setError] = useState<string | null>(null)

  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number>(performance.now())
  const fpsEMARef = useRef<number>(0)
  const earSmoothedRef = useRef<number>(1)
  const closedFramesRef = useRef<number>(0)
  const blinkTimesRef = useRef<number[]>([])
  const closedSinceRef = useRef<number | null>(null)
  const lastAlertAtRef = useRef<number>(0)
  const droopAccumRef = useRef<number>(0)
  const perclosWindowRef = useRef<{ t: number; closed: boolean }[]>([])

  const sensitivityRef = useRef(settings.sensitivity)
  const cooldownRef = useRef(settings.alertCooldownSec)
  const delayRef = useRef(settings.alertDelaySec)
  const triggerOnBlinkRef = useRef(settings.triggerOnBlink)
  const drowsyClosureRef = useRef(settings.drowsyClosureSec)
  useEffect(() => {
    sensitivityRef.current = settings.sensitivity
    cooldownRef.current = settings.alertCooldownSec
    delayRef.current = settings.alertDelaySec
    triggerOnBlinkRef.current = settings.triggerOnBlink
    drowsyClosureRef.current = settings.drowsyClosureSec
  }, [
    settings.sensitivity,
    settings.alertCooldownSec,
    settings.alertDelaySec,
    settings.triggerOnBlink,
    settings.drowsyClosureSec,
  ])

  const loadModels = useCallback(async () => {
    try {
      if (modelsReady) return
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
      ])
      setModelsReady(true)
    } catch (e) {
      console.error(e)
      setError('Failed to load face detection models. Check your internet connection.')
    }
  }, [modelsReady, setModelsReady])

  useEffect(() => {
    void loadModels()
  }, [loadModels])

  useEffect(() => {
    if (!enabled || !modelsReady) return
    const video = videoRef.current
    if (!video) return

    let stopped = false
    const detector = new faceapi.TinyFaceDetectorOptions({
      inputSize: 224,
      scoreThreshold: 0.4,
    })

    const tick = async () => {
      if (stopped) return
      const now = performance.now()
      const dt = now - lastFrameRef.current
      lastFrameRef.current = now
      const instantFps = dt > 0 ? 1000 / dt : 0
      fpsEMARef.current = fpsEMARef.current * 0.85 + instantFps * 0.15

      try {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          const result = await faceapi
            .detectSingleFace(video, detector)
            .withFaceLandmarks(true)

          const overlay = overlayRef?.current
          if (overlay) {
            const ctx = overlay.getContext('2d')
            if (ctx) {
              overlay.width = video.videoWidth
              overlay.height = video.videoHeight
              ctx.clearRect(0, 0, overlay.width, overlay.height)
            }
          }

          if (result) {
            const lm = result.landmarks
            const leftEye = lm.getLeftEye()
            const rightEye = lm.getRightEye()
            const earL = eyeAspectRatio(leftEye)
            const earR = eyeAspectRatio(rightEye)
            const ear = (earL + earR) / 2
            earSmoothedRef.current = earSmoothedRef.current * 0.5 + ear * 0.5
            const smoothedEar = earSmoothedRef.current

            const threshold = 0.18 + sensitivityRef.current * 0.10
            const eyeState = classifyEAR(smoothedEar, threshold) as EyeState

            const eyesShut = eyeState === 'closed'

            let blinkJustCompleted = false
            if (eyesShut) {
              closedFramesRef.current += 1
              if (closedSinceRef.current == null) closedSinceRef.current = now
            } else {
              if (closedFramesRef.current >= 2 && closedFramesRef.current <= 12) {
                blinkTimesRef.current.push(now)
                incrementBlink()
                blinkJustCompleted = true
              }
              closedFramesRef.current = 0
              closedSinceRef.current = null
            }

            const cutoff = now - 60_000
            blinkTimesRef.current = blinkTimesRef.current.filter((t) => t > cutoff)
            const blinkRate = blinkTimesRef.current.length

            perclosWindowRef.current.push({ t: now, closed: eyeState !== 'open' })
            const perclosCutoff = now - 30_000
            perclosWindowRef.current = perclosWindowRef.current.filter(
              (p) => p.t > perclosCutoff,
            )
            const perclos =
              perclosWindowRef.current.length === 0
                ? 0
                : perclosWindowRef.current.filter((p) => p.closed).length /
                  perclosWindowRef.current.length

            const nose = lm.getNose()
            const jaw = lm.getJawOutline()
            const noseTip = nose[nose.length - 1]
            const jawCenter = jaw[Math.floor(jaw.length / 2)]
            const headPitch = (noseTip.y - jawCenter.y) / (jaw[16].x - jaw[0].x || 1)
            if (headPitch > 0.05) droopAccumRef.current += dt
            else droopAccumRef.current = Math.max(0, droopAccumRef.current - dt * 0.5)

            const closedDur = closedSinceRef.current ? (now - closedSinceRef.current) / 1000 : 0
            const fatigueFromPerclos = Math.min(perclos * 1.6, 1)
            const fatigueFromClosure = Math.min(closedDur / 3, 1)
            const fatigueFromDroop = Math.min(droopAccumRef.current / 4000, 1)
            const fatigueFromBlink =
              blinkRate < 6 ? 0.3 : blinkRate > 30 ? 0.4 : 0
            const fatigueScore = Math.min(
              1,
              fatigueFromPerclos * 0.45 +
                fatigueFromClosure * 0.35 +
                fatigueFromDroop * 0.2 +
                fatigueFromBlink,
            )

            if (overlay) {
              const ctx = overlay.getContext('2d')
              if (ctx) {
                const drawEye = (pts: faceapi.Point[]) => {
                  ctx.beginPath()
                  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
                  ctx.closePath()
                  ctx.lineWidth = 2
                  ctx.strokeStyle =
                    eyeState === 'open'
                      ? 'rgba(34,211,238,0.95)'
                      : eyeState === 'partial'
                        ? 'rgba(250,204,21,0.95)'
                        : 'rgba(244,63,94,0.95)'
                  ctx.stroke()
                }
                drawEye(leftEye)
                drawEye(rightEye)
                const box = result.detection.box
                ctx.strokeStyle = 'rgba(165,180,252,0.55)'
                ctx.lineWidth = 1.5
                ctx.setLineDash([6, 6])
                ctx.strokeRect(box.x, box.y, box.width, box.height)
                ctx.setLineDash([])
              }
            }

            const nextMetrics: DetectionMetrics = {
              ear: smoothedEar,
              eyeState,
              fps: fpsEMARef.current,
              blinkRate,
              fatigueScore,
              facePresent: true,
              perclos,
              headPitch,
              closedDurSec: closedDur,
              drowsyThresholdSec: drowsyClosureRef.current,
            }
            setMetrics(nextMetrics)

            pushSample({
              t: Date.now(),
              ear: smoothedEar,
              eyeState,
              blinkRate,
              fatigueScore,
              headPitch,
            })

            const closureThreshold = drowsyClosureRef.current
            const realAlert =
              closedDur >= closureThreshold ||
              fatigueScore > 0.75 ||
              perclos > 0.55
            const demoAlert = triggerOnBlinkRef.current && blinkJustCompleted
            const effectiveCooldown =
              demoAlert && !realAlert ? 1.5 : cooldownRef.current
            const shouldAlert =
              (realAlert || demoAlert) &&
              now - lastAlertAtRef.current > effectiveCooldown * 1000
            if (shouldAlert) {
              lastAlertAtRef.current = now
              const reason =
                closedDur >= closureThreshold
                  ? `Eyes closed ${closedDur.toFixed(1)}s — driver may be asleep`
                  : perclos > 0.55
                    ? 'PERCLOS exceeded threshold'
                    : demoAlert && !realAlert
                      ? 'Blink detected (demo mode)'
                      : 'Sustained drowsiness signals'
              const severity: 'low' | 'medium' | 'high' =
                fatigueScore > 0.85 || closedDur > 2.5
                  ? 'high'
                  : closedDur >= closureThreshold || fatigueScore > 0.6
                    ? 'medium'
                    : 'low'
              onAlert?.(reason, severity)
            }
          } else {
            closedFramesRef.current = 0
            closedSinceRef.current = null
            setMetrics((m) => ({
              ...m,
              facePresent: false,
              eyeState: 'unknown',
              fps: fpsEMARef.current,
              closedDurSec: 0,
              drowsyThresholdSec: drowsyClosureRef.current,
            }))
          }
        }
      } catch (e) {
        console.error(e)
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      stopped = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [enabled, modelsReady, videoRef, overlayRef, onAlert, pushSample, incrementBlink])

  return { metrics, error, modelsReady }
}
