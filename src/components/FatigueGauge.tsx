import { motion } from 'framer-motion'

export function FatigueGauge({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value))
  const angle = -120 + pct * 240
  const stroke =
    pct < 0.4 ? '#22d3ee' : pct < 0.7 ? '#facc15' : '#f43f5e'
  const label = pct < 0.4 ? 'Alert' : pct < 0.7 ? 'Caution' : 'Drowsy'

  const r = 70
  const cx = 100
  const cy = 100
  const startA = -120
  const endA = 120
  const toRad = (d: number) => (d * Math.PI) / 180
  const trackPath = describeArc(cx, cy, r, startA, endA)
  const valuePath = describeArc(cx, cy, r, startA, startA + pct * 240)

  return (
    <div className="relative">
      <svg viewBox="0 0 200 200" className="w-full">
        <defs>
          <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#f43f5e" />
          </linearGradient>
        </defs>
        <path d={trackPath} fill="none" className="gauge-track" strokeWidth={14} strokeLinecap="round" />
        <motion.path
          d={valuePath}
          fill="none"
          stroke="url(#gauge-grad)"
          strokeWidth={14}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6 }}
        />
        <motion.line
          x1={cx}
          y1={cy}
          x2={cx + (r - 10) * Math.cos(toRad(angle - 90))}
          y2={cy + (r - 10) * Math.sin(toRad(angle - 90))}
          stroke={stroke}
          strokeWidth={3}
          strokeLinecap="round"
          initial={false}
          animate={{ rotate: 0 }}
        />
        <circle cx={cx} cy={cy} r={6} fill={stroke} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-6">
        <p className="font-display text-4xl font-bold" style={{ color: stroke }}>
          {Math.round(pct * 100)}
        </p>
        <p className="text-xs uppercase tracking-widest text-white/55">{label}</p>
      </div>
    </div>
  )
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}
function describeArc(cx: number, cy: number, r: number, startA: number, endA: number) {
  const start = polarToCartesian(cx, cy, r, endA)
  const end = polarToCartesian(cx, cy, r, startA)
  const largeArc = endA - startA <= 180 ? 0 : 1
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`
}
