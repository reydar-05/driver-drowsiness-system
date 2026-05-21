import { motion } from 'framer-motion'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const steps = [
  {
    n: 1,
    emoji: '👤',
    title: 'Enter your details',
    desc: 'Add your name and vehicle ID on the Start screen so the report can be saved against your session.',
    tint: 'from-indigo-500 to-fuchsia-500',
  },
  {
    n: 2,
    emoji: '📷',
    title: 'Allow camera access',
    desc: 'When prompted, click "Allow". Your video stays on-device — nothing is uploaded.',
    tint: 'from-cyan-400 to-emerald-400',
  },
  {
    n: 3,
    emoji: '💡',
    title: 'Position your face',
    desc: 'Sit so your face is centered with even lighting. Avoid backlighting from windows or sunroof.',
    tint: 'from-amber-400 to-orange-500',
  },
  {
    n: 4,
    emoji: '⚙️',
    title: 'Tune sensitivity',
    desc: 'In Settings, adjust detection sensitivity and alert delay to fit your driving style.',
    tint: 'from-sky-500 to-blue-600',
  },
  {
    n: 5,
    emoji: '🚨',
    title: 'Listen for alerts',
    desc: 'When fatigue signals exceed the threshold, the Alert screen takes over with audio + visual warnings.',
    tint: 'from-rose-500 to-red-600',
  },
  {
    n: 6,
    emoji: '📊',
    title: 'Review your report',
    desc: 'After your trip, open the Report screen for blink-rate trends, fatigue timeline, and event log.',
    tint: 'from-violet-500 to-purple-600',
  },
]

export function InstructionsScreen() {
  const navigate = useAppStore((s) => s.navigate)

  return (
    <div className="mx-auto w-full max-w-5xl">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-8">
        <span className="chip bg-amber-500/10 text-amber-300 ring-1 ring-amber-400/20">
          Quick start · 6 steps
        </span>
        <h2 className="mt-3 font-display text-3xl font-semibold gradient-text">
          How to set up DrowsyGuard
        </h2>
        <p className="mt-2 max-w-2xl text-white/65">
          Follow the steps below before you hit the road. The whole setup takes about a minute.
        </p>
      </motion.div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {steps.map((s, i) => (
          <motion.div
            key={s.n}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="card relative !p-6"
          >
            <div className="flex items-start gap-4">
              <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${s.tint} text-2xl shadow-lg`}>
                <span>{s.emoji}</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/45">
                  <span>Step {s.n}</span>
                  <ChevronRight size={12} />
                </div>
                <h3 className="mt-1 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-white/65">{s.desc}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={() => navigate('monitoring')}>
          I'm ready — start monitoring <ArrowRight size={16} />
        </button>
        <button className="btn btn-ghost" onClick={() => navigate('settings')}>
          Open settings
        </button>
      </div>
    </div>
  )
}
