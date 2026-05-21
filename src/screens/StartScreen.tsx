import { motion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Cpu,
  Eye,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { useAppStore } from '../store/appStore'

export function StartScreen() {
  const driver = useAppStore((s) => s.driver)
  const setDriver = useAppStore((s) => s.setDriver)
  const navigate = useAppStore((s) => s.navigate)
  const startSession = useAppStore((s) => s.startSession)

  const canStart = driver.driverName.trim().length > 1

  const beginMonitoring = () => {
    if (!canStart) return
    startSession()
    navigate('monitoring')
  }

  const stats: { icon: React.ComponentType<{ size?: number }>; label: string; value: string; tint: string }[] = [
    { icon: Eye, label: 'Detection FPS', value: '30+', tint: 'from-cyan-400 to-emerald-400' },
    { icon: ShieldCheck, label: 'On-device', value: '100%', tint: 'from-violet-500 to-fuchsia-500' },
    { icon: Sparkles, label: 'Latency', value: '<50ms', tint: 'from-amber-400 to-orange-500' },
  ]

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[1.1fr_1fr]">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card relative overflow-hidden !p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl" />

        <span className="chip bg-white/5 text-white/70 ring-1 ring-white/10">
          <Sparkles size={12} /> Edge AI · Vision
        </span>

        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight md:text-5xl">
          Drive sharp.
          <br />
          <span className="gradient-text">Stay awake.</span>
        </h1>
        <p className="mt-3 max-w-md text-white/65">
          Real-time driver drowsiness detection that runs entirely on your device.
          Eye-aspect-ratio, blink rate, PERCLOS and head pose — fused into a single
          fatigue score.
        </p>

        <div className="mt-7 grid grid-cols-3 gap-3">
          {stats.map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label} className="card !p-4">
                <div className={`grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br ${s.tint}`}>
                  <Icon size={16} />
                </div>
                <p className="mt-3 font-display text-2xl font-semibold">{s.value}</p>
                <p className="text-xs text-white/55">{s.label}</p>
              </div>
            )
          })}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button
            className="btn btn-primary"
            onClick={beginMonitoring}
            disabled={!canStart}
            style={{ opacity: canStart ? 1 : 0.55, cursor: canStart ? 'pointer' : 'not-allowed' }}
          >
            <Activity size={16} /> Start Monitoring <ArrowRight size={16} />
          </button>
          <button className="btn btn-ghost" onClick={() => navigate('instructions')}>
            <BookOpen size={16} /> View Instructions
          </button>
          <button className="btn btn-ghost" onClick={() => navigate('status')}>
            <Cpu size={16} /> System Status
          </button>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card !p-8"
      >
        <h3 className="font-display text-xl font-semibold">Driver profile</h3>
        <p className="mt-1 text-sm text-white/55">
          Your name and vehicle ID are saved with the session report.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="label">Driver name</label>
            <input
              className="input"
              placeholder="e.g. Renu Gopu"
              value={driver.driverName}
              onChange={(e) => setDriver({ driverName: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Vehicle ID</label>
            <input
              className="input"
              placeholder="e.g. KA-05-AX-1234"
              value={driver.vehicleId}
              onChange={(e) => setDriver({ vehicleId: e.target.value })}
            />
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3">
          <button className="btn btn-secondary" onClick={beginMonitoring} disabled={!canStart} style={{ opacity: canStart ? 1 : 0.55 }}>
            <Eye size={16} /> Begin
          </button>
          <button className="btn btn-warning" onClick={() => navigate('alert')}>
            Test alert
          </button>
        </div>

        <p className="mt-4 text-xs text-white/45">
          Tip: Allow camera access when prompted. The video stream never leaves your browser.
        </p>
      </motion.section>
    </div>
  )
}
