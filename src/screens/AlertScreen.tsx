import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Coffee,
  MapPin,
  Volume2,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/appStore'
import { playAlertPattern } from '../utils/sound'

export function AlertScreen() {
  const navigate = useAppStore((s) => s.navigate)
  const alerts = useAppStore((s) => s.alerts)
  const settings = useAppStore((s) => s.settings)
  const intervalRef = useRef<number | null>(null)

  const last = alerts.at(-1)

  useEffect(() => {
    if (settings.audioAlerts) {
      playAlertPattern(settings.volume)
      intervalRef.current = window.setInterval(() => {
        playAlertPattern(settings.volume)
      }, 3500)
    }
    if (settings.vibrationAlerts && 'vibrate' in navigator) {
      navigator.vibrate?.([200, 100, 200, 100, 400])
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [settings.audioAlerts, settings.vibrationAlerts, settings.volume])

  const acknowledge = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    navigate('monitoring')
  }

  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl">
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-rose-600/30 via-red-700/20 to-orange-600/20"
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      </div>

      <motion.section
        initial={{ scale: 0.97, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="card relative overflow-hidden border-rose-500/30 !p-10"
        style={{ borderColor: 'rgba(244,63,94,0.4)' }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-pulse-ring" />
            <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-pulse-ring" style={{ animationDelay: '0.7s' }} />
            <div className="relative grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-red-700 shadow-2xl shadow-rose-700/50">
              <AlertTriangle size={48} className="text-white" />
            </div>
          </div>

          <motion.h1
            className="mt-7 font-display text-5xl font-bold text-white md:text-6xl"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          >
            DROWSINESS DETECTED
          </motion.h1>
          <p className="mt-3 max-w-xl text-rose-100/85">
            {last?.reason ?? 'Sustained eye closure detected. Pull over safely as soon as possible.'}
          </p>

          <div className="mt-6 flex items-center gap-2 text-rose-100">
            <Volume2 size={18} className={settings.audioAlerts ? 'animate-pulse' : 'opacity-40'} />
            <span className="text-sm font-medium">
              {settings.audioAlerts ? 'Audio alert active' : 'Audio alert muted'}
            </span>
          </div>

          <div className="mt-8 grid w-full gap-3 sm:grid-cols-3">
            <button onClick={acknowledge} className="btn btn-warning">
              <XCircle size={16} /> I'm awake
            </button>
            <button className="btn btn-secondary" onClick={() => window.open('https://www.google.com/maps/search/rest+stops+near+me/', '_blank')}>
              <MapPin size={16} /> Find rest stop
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('report')}>
              <Activity size={16} /> View report
            </button>
          </div>

          <p className="mt-6 flex items-center gap-2 text-xs text-rose-100/70">
            <Coffee size={14} /> If you feel tired, take a 15-minute break before driving again.
          </p>
        </div>
      </motion.section>

      {alerts.length > 0 && (
        <div className="mt-5 card !p-5">
          <h3 className="font-display text-sm font-semibold text-white/80">Recent alerts</h3>
          <ul className="mt-3 space-y-2">
            {alerts.slice(-5).reverse().map((a, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      a.severity === 'high' ? 'bg-rose-500' : a.severity === 'medium' ? 'bg-amber-400' : 'bg-yellow-300'
                    }`}
                  />
                  <span className="text-white/80">{a.reason}</span>
                </div>
                <span className="text-xs text-white/45">{new Date(a.t).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
