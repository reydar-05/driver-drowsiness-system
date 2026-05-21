import { Activity, Menu } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const screenTitles: Record<string, string> = {
  start: 'Welcome',
  monitoring: 'Live Monitoring',
  instructions: 'Setup & Instructions',
  alert: 'Alert Center',
  report: 'Session Report',
  settings: 'Settings',
  status: 'System Status',
}

export function TopBar() {
  const screen = useAppStore((s) => s.screen)
  const driver = useAppStore((s) => s.driver)
  const navigate = useAppStore((s) => s.navigate)

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/5 bg-black/30 px-5 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <button
          className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 ring-1 ring-white/10 md:hidden"
          onClick={() => navigate('start')}
          aria-label="Open menu"
        >
          <Menu size={16} />
        </button>
        <div className="flex items-center gap-2 md:hidden">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400">
            <Activity size={16} className="text-white" />
          </div>
          <span className="font-display text-base font-semibold">DrowsyGuard</span>
        </div>
        <div className="hidden md:block">
          <p className="text-xs uppercase tracking-widest text-white/40">DrowsyGuard</p>
          <h2 className="font-display text-2xl font-semibold gradient-text">
            {screenTitles[screen] ?? screen}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {driver.startedAt && (
          <span className="chip bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Session live
          </span>
        )}
        <span className="hidden text-xs text-white/45 md:block">
          {new Date().toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })}
        </span>
      </div>
    </header>
  )
}
