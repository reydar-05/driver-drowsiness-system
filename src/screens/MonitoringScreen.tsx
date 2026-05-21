import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Camera,
  CameraOff,
  Eye,
  Pause,
  Play,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FatigueGauge } from '../components/FatigueGauge'
import { useCamera } from '../detection/useCamera'
import { useDrowsinessDetector } from '../detection/useDrowsinessDetector'
import { useAppStore } from '../store/appStore'

export function MonitoringScreen() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraOn = useAppStore((s) => s.cameraOn)
  const setCameraOn = useAppStore((s) => s.setCameraOn)
  const settings = useAppStore((s) => s.settings)
  const driver = useAppStore((s) => s.driver)
  const navigate = useAppStore((s) => s.navigate)
  const pushAlert = useAppStore((s) => s.pushAlert)
  const blinkCount = useAppStore((s) => s.blinkCount)
  const samples = useAppStore((s) => s.samples)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    setCameraOn(true)
    return () => setCameraOn(false)
  }, [setCameraOn])

  const onAlert = useCallback(
    (reason: string, severity: 'low' | 'medium' | 'high') => {
      pushAlert({ t: Date.now(), reason, severity })
      if (settings.visualAlerts) navigate('alert')
    },
    [pushAlert, navigate, settings.visualAlerts],
  )

  const { error: camError, streaming } = useCamera({
    videoRef,
    enabled: cameraOn && !paused,
  })
  const { metrics, error: detError, modelsReady } = useDrowsinessDetector({
    videoRef,
    overlayRef: canvasRef,
    enabled: cameraOn && !paused && streaming,
    onAlert,
  })

  const sessionMs = driver.startedAt ? Date.now() - driver.startedAt : 0

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[1.5fr_1fr]">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden !p-0">
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="h-full w-full object-cover"
            style={{ transform: settings.cameraMirrored ? 'scaleX(-1)' : 'none' }}
          />
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ transform: settings.cameraMirrored ? 'scaleX(-1)' : 'none' }}
          />

          {!streaming && (
            <div className="absolute inset-0 grid place-items-center bg-black/70 text-center">
              <div>
                <CameraOff className="mx-auto mb-2 text-white/50" size={36} />
                <p className="text-sm text-white/65">
                  {camError ?? 'Starting camera…'}
                </p>
              </div>
            </div>
          )}

          {!modelsReady && streaming && (
            <div className="absolute inset-0 grid place-items-center bg-black/55 backdrop-blur-sm">
              <div className="card !p-5 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                <p className="mt-3 text-sm">Loading detection models…</p>
                <p className="mt-1 text-xs text-white/50">First-time download from CDN</p>
              </div>
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
            <span className="chip bg-black/55 text-white/80 ring-1 ring-white/15 backdrop-blur">
              <span className={`h-1.5 w-1.5 rounded-full ${streaming ? 'animate-pulse bg-emerald-400' : 'bg-white/40'}`} />
              {streaming ? 'Live' : 'Idle'}
            </span>
            <span className="chip bg-black/55 text-white/80 ring-1 ring-white/15 backdrop-blur">
              {Math.round(metrics.fps)} fps
            </span>
            {metrics.facePresent ? (
              <span className="chip bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30 backdrop-blur">
                <Eye size={12} /> Face detected
              </span>
            ) : (
              <span className="chip bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30 backdrop-blur">
                <AlertTriangle size={12} /> No face
              </span>
            )}
          </div>

          <div className="absolute bottom-3 right-3 flex gap-2">
            <button
              className="btn btn-ghost !px-3 !py-2 text-xs backdrop-blur"
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <><Play size={14} /> Resume</> : <><Pause size={14} /> Pause</>}
            </button>
            <button
              className="btn btn-ghost !px-3 !py-2 text-xs backdrop-blur"
              onClick={() => setCameraOn(!cameraOn)}
            >
              {cameraOn ? <><CameraOff size={14} /> Off</> : <><Camera size={14} /> On</>}
            </button>
          </div>

          {detError && (
            <div className="absolute bottom-3 left-3 max-w-sm rounded-xl bg-rose-500/20 px-3 py-2 text-xs text-rose-100 ring-1 ring-rose-400/30 backdrop-blur">
              {detError}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
          <Metric label="Eye state" value={metrics.eyeState.toUpperCase()} accent={eyeColor(metrics.eyeState)} />
          <Metric label="EAR" value={metrics.ear.toFixed(2)} accent="#a5b4fc" />
          <Metric label="Blinks/min" value={`${metrics.blinkRate}`} accent="#22d3ee" />
          <Metric label="PERCLOS" value={`${Math.round(metrics.perclos * 100)}%`} accent={metrics.perclos > 0.4 ? '#f43f5e' : '#22d3ee'} />
        </div>

        <div className="px-5 pb-5">
          <ClosureMeter closed={metrics.closedDurSec} threshold={metrics.drowsyThresholdSec} />
        </div>
      </motion.section>

      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Fatigue score</h3>
              <p className="text-xs text-white/55">Fused signal of EAR · PERCLOS · head pose</p>
            </div>
            <span className="chip bg-violet-500/10 text-violet-300 ring-1 ring-violet-400/20">
              <Activity size={12} /> Real-time
            </span>
          </div>
          <FatigueGauge value={metrics.fatigueScore} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Eye indicators</h3>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <EyeIndicator label="Left eye" state={metrics.eyeState} />
            <EyeIndicator label="Right eye" state={metrics.eyeState} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <MiniStat label="Total blinks" value={`${blinkCount}`} />
            <MiniStat label="Session" value={fmtMs(sessionMs)} />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Live samples</h3>
          <p className="text-xs text-white/55">Latest values streamed into the report.</p>
          <div className="mt-3 max-h-48 overflow-auto scrollbar-thin font-mono text-[11px] text-white/65">
            {samples.slice(-10).reverse().map((s) => (
              <div key={s.t} className="flex justify-between border-b border-white/5 py-1">
                <span>{new Date(s.t).toLocaleTimeString()}</span>
                <span style={{ color: eyeColor(s.eyeState) }}>{s.eyeState}</span>
                <span>EAR {s.ear.toFixed(2)}</span>
                <span>F {Math.round(s.fatigueScore * 100)}</span>
              </div>
            ))}
            {samples.length === 0 && <div className="py-3 text-center text-white/40">Waiting for first frame…</div>}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function ClosureMeter({ closed, threshold }: { closed: number; threshold: number }) {
  const pct = Math.min(100, (closed / threshold) * 100)
  const danger = pct >= 100
  const warn = pct >= 60
  const color = danger ? '#f43f5e' : warn ? '#facc15' : '#22d3ee'
  return (
    <div className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-white/65">Eye-closure timer</span>
        <span className="font-mono" style={{ color }}>
          {closed.toFixed(1)}s / {threshold.toFixed(1)}s
        </span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: color }}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.15, ease: 'linear' }}
        />
      </div>
      <p className="mt-2 text-[11px] text-white/45">
        {danger
          ? 'Drowsy threshold reached — alerting.'
          : warn
            ? 'Eyes closed — alert imminent if sustained.'
            : 'Quick blinks are normal and ignored.'}
      </p>
    </div>
  )
}

function Metric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
      <p className="text-[11px] uppercase tracking-widest text-white/45">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold" style={{ color: accent }}>
        {value}
      </p>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
      <p className="text-[11px] uppercase tracking-widest text-white/45">{label}</p>
      <p className="mt-1 font-display text-base font-semibold">{value}</p>
    </div>
  )
}

function EyeIndicator({ label, state }: { label: string; state: string }) {
  const isOpen = state === 'open'
  const isPartial = state === 'partial'
  const color = eyeColor(state)
  return (
    <div className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/55">{label}</span>
        <span className="text-[11px] font-semibold" style={{ color }}>
          {state.toUpperCase()}
        </span>
      </div>
      <div className="mt-3 grid h-14 place-items-center">
        <svg viewBox="0 0 80 36" className="h-12 w-full">
          <motion.path
            d={isOpen ? 'M 6 18 Q 40 -8 74 18 Q 40 44 6 18 Z' : isPartial ? 'M 6 18 Q 40 4 74 18 Q 40 32 6 18 Z' : 'M 6 18 Q 40 14 74 18'}
            fill={isOpen ? 'rgba(255,255,255,0.04)' : 'transparent'}
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            initial={false}
            animate={{ d: isOpen ? 'M 6 18 Q 40 -8 74 18 Q 40 44 6 18 Z' : isPartial ? 'M 6 18 Q 40 4 74 18 Q 40 32 6 18 Z' : 'M 6 18 Q 40 14 74 18' }}
            transition={{ duration: 0.18 }}
          />
          {(isOpen || isPartial) && (
            <circle cx="40" cy="18" r={isOpen ? 6 : 4} fill={color} />
          )}
        </svg>
      </div>
    </div>
  )
}

function eyeColor(state: string) {
  return state === 'open' ? '#22d3ee' : state === 'partial' ? '#facc15' : state === 'closed' ? '#f43f5e' : '#94a3b8'
}

function fmtMs(ms: number) {
  if (ms <= 0) return '0:00'
  const total = Math.floor(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
