import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Cpu,
  Eye,
  Home,
  ListChecks,
  Settings as SettingsIcon,
} from 'lucide-react'
import type { ScreenId } from '../store/appStore'
import { useAppStore } from '../store/appStore'

const items: {
  id: ScreenId
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  gradient: string
}[] = [
  { id: 'start', label: 'Start', icon: Home, gradient: 'from-indigo-500 to-fuchsia-500' },
  { id: 'monitoring', label: 'Monitoring', icon: Eye, gradient: 'from-cyan-400 to-emerald-400' },
  { id: 'instructions', label: 'Instructions', icon: ListChecks, gradient: 'from-amber-400 to-orange-500' },
  { id: 'alert', label: 'Alerts', icon: AlertTriangle, gradient: 'from-rose-500 to-red-600' },
  { id: 'report', label: 'Report', icon: BarChart3, gradient: 'from-violet-500 to-purple-600' },
  { id: 'settings', label: 'Settings', icon: SettingsIcon, gradient: 'from-sky-500 to-blue-600' },
  { id: 'status', label: 'System', icon: Cpu, gradient: 'from-emerald-500 to-teal-600' },
]

export function Sidebar() {
  const screen = useAppStore((s) => s.screen)
  const navigate = useAppStore((s) => s.navigate)
  const driver = useAppStore((s) => s.driver)
  const cameraOn = useAppStore((s) => s.cameraOn)

  return (
    <aside className="hidden h-screen w-72 flex-col gap-2 border-r border-white/5 bg-black/30 p-5 backdrop-blur-xl md:flex">
      <div className="flex items-center gap-3 px-1 pb-4">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400 shadow-lg shadow-fuchsia-500/30">
          <Activity className="text-white" size={22} />
        </div>
        <div>
          <p className="font-display text-lg font-semibold leading-tight">DrowsyGuard</p>
          <p className="text-xs text-white/55">Edge AI Driver Monitor</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1.5">
        {items.map((it) => {
          const Icon = it.icon
          const active = screen === it.id
          return (
            <button
              key={it.id}
              onClick={() => navigate(it.id)}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                active ? 'text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl bg-white/8 ring-1 ring-white/10"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
              <span
                className={`relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br ${it.gradient} shadow-md ${
                  active ? '' : 'opacity-80 group-hover:opacity-100'
                }`}
              >
                <Icon size={16} className="text-white" />
              </span>
              <span className="relative text-sm font-medium">{it.label}</span>
              {it.id === 'monitoring' && cameraOn && (
                <span className="relative ml-auto h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              )}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto card !p-4">
        <p className="text-xs text-white/55">Active Driver</p>
        <p className="truncate text-sm font-semibold">{driver.driverName || '—'}</p>
        <p className="text-xs text-white/45">{driver.vehicleId || 'No vehicle ID'}</p>
        <div className="mt-3 flex items-center justify-between text-[11px]">
          <span className="chip bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Edge mode
          </span>
          <span className="text-white/45">v1.0</span>
        </div>
      </div>
    </aside>
  )
}
