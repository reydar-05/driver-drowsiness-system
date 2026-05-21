import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Clock,
  Eye,
  Gauge,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMemo } from 'react'
import { useAppStore } from '../store/appStore'

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  gradient,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ComponentType<{ size?: number }>
  gradient: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card relative overflow-hidden !p-5"
    >
      <div className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${gradient} opacity-30 blur-2xl`} />
      <div className={`grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br ${gradient}`}>
        <Icon size={16} />
      </div>
      <p className="mt-3 text-xs uppercase tracking-widest text-white/50">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-white/55">{sub}</p>}
    </motion.div>
  )
}

const tooltipStyle = {
  contentStyle: {
    background: 'rgba(13,15,23,0.95)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    color: '#e6e8f0',
    fontSize: 12,
  },
  labelStyle: { color: '#a5b4fc' },
} as const

export function ReportScreen() {
  const samples = useAppStore((s) => s.samples)
  const alerts = useAppStore((s) => s.alerts)
  const driver = useAppStore((s) => s.driver)
  const blinkCount = useAppStore((s) => s.blinkCount)
  const navigate = useAppStore((s) => s.navigate)

  const series = useMemo(() => {
    if (samples.length === 0) return []
    const start = samples[0].t
    return samples.map((s) => ({
      ts: ((s.t - start) / 1000).toFixed(0),
      blinkRate: s.blinkRate,
      fatigue: Math.round(s.fatigueScore * 100),
      ear: parseFloat(s.ear.toFixed(3)),
    }))
  }, [samples])

  const decimated = useMemo(() => {
    if (series.length <= 80) return series
    const step = Math.ceil(series.length / 80)
    return series.filter((_, i) => i % step === 0)
  }, [series])

  const eyeStateCounts = useMemo(() => {
    const counts = { open: 0, partial: 0, closed: 0, unknown: 0 }
    samples.forEach((s) => {
      counts[s.eyeState] = (counts[s.eyeState] ?? 0) + 1
    })
    return [
      { name: 'Open', value: counts.open, color: '#22d3ee' },
      { name: 'Partial', value: counts.partial, color: '#facc15' },
      { name: 'Closed', value: counts.closed, color: '#f43f5e' },
      { name: 'Unknown', value: counts.unknown, color: '#64748b' },
    ].filter((d) => d.value > 0)
  }, [samples])

  const avgFatigue = samples.length === 0 ? 0 : Math.round((samples.reduce((a, s) => a + s.fatigueScore, 0) / samples.length) * 100)
  const peakFatigue = samples.length === 0 ? 0 : Math.round(Math.max(...samples.map((s) => s.fatigueScore)) * 100)
  const avgBlink = samples.length === 0 ? 0 : Math.round(samples.reduce((a, s) => a + s.blinkRate, 0) / samples.length)
  const sessionMinutes =
    driver.startedAt
      ? ((Date.now() - driver.startedAt) / 60000).toFixed(1)
      : samples.length > 0
        ? ((samples.at(-1)!.t - samples[0].t) / 60000).toFixed(1)
        : '0.0'

  const alertBuckets = useMemo(() => {
    const buckets: Record<string, number> = { Low: 0, Medium: 0, High: 0 }
    alerts.forEach((a) => {
      const k = a.severity[0].toUpperCase() + a.severity.slice(1)
      buckets[k] = (buckets[k] ?? 0) + 1
    })
    return Object.entries(buckets).map(([name, value]) => ({ name, value }))
  }, [alerts])

  if (samples.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <div className="card !p-10 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700">
            <Activity size={20} />
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold">No session data yet</h2>
          <p className="mt-2 text-white/60">
            Start a monitoring session to see live fatigue analytics, blink-rate trends, and an event log here.
          </p>
          <button className="btn btn-primary mt-6" onClick={() => navigate('monitoring')}>
            <Eye size={16} /> Start monitoring
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Session" value={`${sessionMinutes} min`} sub={driver.driverName || 'Driver'} icon={Clock} gradient="from-indigo-500 to-fuchsia-500" />
        <StatCard label="Avg fatigue" value={`${avgFatigue}%`} sub={`Peak ${peakFatigue}%`} icon={Gauge} gradient="from-rose-500 to-orange-500" />
        <StatCard label="Total blinks" value={`${blinkCount}`} sub={`Avg ${avgBlink}/min`} icon={Eye} gradient="from-cyan-400 to-emerald-400" />
        <StatCard label="Alerts" value={`${alerts.length}`} sub={`${alertBuckets.find((b) => b.name === 'High')?.value ?? 0} high severity`} icon={AlertTriangle} gradient="from-amber-400 to-red-500" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card !p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold">Fatigue score over time</h3>
              <p className="text-xs text-white/50">Higher = more drowsy. Spikes correlate with alert events.</p>
            </div>
            <span className="chip bg-violet-500/10 text-violet-300 ring-1 ring-violet-400/20">
              <TrendingUp size={12} /> Live
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={decimated} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="fGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.7} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="ts" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }} tickLine={false} axisLine={false} unit="s" />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="fatigue" stroke="#f43f5e" strokeWidth={2} fill="url(#fGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Eye-state mix</h3>
          <p className="text-xs text-white/50">Distribution across the session.</p>
          <div className="mt-2 h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={eyeStateCounts} dataKey="value" innerRadius={48} outerRadius={80} paddingAngle={3}>
                  {eyeStateCounts.map((d) => (
                    <Cell key={d.name} fill={d.color} stroke="rgba(13,15,23,0.9)" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {eyeStateCounts.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                <span className="text-white/70">{d.name}</span>
                <span className="ml-auto text-white/45">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Blink rate (per minute)</h3>
          <p className="text-xs text-white/50">Healthy waking range is roughly 12–24 blinks/min.</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <LineChart data={decimated} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="ts" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }} tickLine={false} axisLine={false} unit="s" />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip {...tooltipStyle} />
                <Line type="monotone" dataKey="blinkRate" stroke="#22d3ee" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Alert severity</h3>
          <p className="text-xs text-white/50">Counts of low / medium / high alerts.</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={alertBuckets} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {alertBuckets.map((d) => (
                    <Cell
                      key={d.name}
                      fill={d.name === 'High' ? '#f43f5e' : d.name === 'Medium' ? '#f59e0b' : '#facc15'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card !p-6">
        <h3 className="font-display text-lg font-semibold">Event log</h3>
        <div className="mt-3 max-h-56 overflow-auto scrollbar-thin">
          {alerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-white/45">No alerts in this session — nice driving!</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {alerts.slice().reverse().map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span
                    className={`chip ring-1 ${
                      a.severity === 'high'
                        ? 'bg-rose-500/15 text-rose-300 ring-rose-400/30'
                        : a.severity === 'medium'
                          ? 'bg-amber-500/15 text-amber-300 ring-amber-400/30'
                          : 'bg-yellow-500/15 text-yellow-300 ring-yellow-400/30'
                    }`}
                  >
                    {a.severity}
                  </span>
                  <span className="flex-1 text-white/80">{a.reason}</span>
                  <span className="text-xs text-white/45">{new Date(a.t).toLocaleTimeString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
