import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { AlertScreen } from './screens/AlertScreen'
import { InstructionsScreen } from './screens/InstructionsScreen'
import { MonitoringScreen } from './screens/MonitoringScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StartScreen } from './screens/StartScreen'
import { SystemStatusScreen } from './screens/SystemStatusScreen'
import { useAppStore } from './store/appStore'

const screens = {
  start: StartScreen,
  monitoring: MonitoringScreen,
  instructions: InstructionsScreen,
  alert: AlertScreen,
  report: ReportScreen,
  settings: SettingsScreen,
  status: SystemStatusScreen,
} as const

function App() {
  const screen = useAppStore((s) => s.screen)
  const Screen = screens[screen]

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto scrollbar-thin px-4 py-6 md:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Screen />
            </motion.div>
          </AnimatePresence>
        </main>
        <MobileNav />
      </div>
    </div>
  )
}

import {
  AlertTriangle,
  BarChart3,
  Cpu,
  Eye,
  Home,
  ListChecks,
  Settings as SettingsIcon,
} from 'lucide-react'

function MobileNav() {
  const screen = useAppStore((s) => s.screen)
  const navigate = useAppStore((s) => s.navigate)
  const items = [
    { id: 'start', icon: Home },
    { id: 'monitoring', icon: Eye },
    { id: 'instructions', icon: ListChecks },
    { id: 'alert', icon: AlertTriangle },
    { id: 'report', icon: BarChart3 },
    { id: 'settings', icon: SettingsIcon },
    { id: 'status', icon: Cpu },
  ] as const

  return (
    <nav className="flex items-center justify-around border-t border-white/5 bg-black/30 p-2 backdrop-blur-xl md:hidden">
      {items.map((it) => {
        const Icon = it.icon
        const active = it.id === screen
        return (
          <button
            key={it.id}
            onClick={() => navigate(it.id)}
            className={`grid h-11 w-11 place-items-center rounded-xl transition ${
              active ? 'bg-white/10 text-white' : 'text-white/55 hover:text-white'
            }`}
          >
            <Icon size={18} />
          </button>
        )
      })}
    </nav>
  )
}

export default App
