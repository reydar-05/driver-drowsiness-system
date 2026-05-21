import { motion } from 'framer-motion'
import { BellRing, Eye, FlipHorizontal, Save, Volume2 } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { playAlertPattern } from '../utils/sound'

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (b: boolean) => void
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 rounded-full p-0.5 transition ${
        checked ? 'bg-gradient-to-r from-emerald-400 to-cyan-400' : 'bg-white/10'
      }`}
      aria-pressed={checked}
    >
      <span
        className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function GradientSlider({
  value,
  min = 0,
  max = 1,
  step = 0.01,
  onChange,
  gradient,
}: {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (v: number) => void
  gradient: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 my-auto h-2 rounded-full"
        style={{
          width: `${pct}%`,
          background: gradient,
        }}
      />
      <div className="pointer-events-none absolute inset-y-0 right-0 my-auto h-2 rounded-full bg-white/10" style={{ left: `${pct}%` }} />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="relative z-10 w-full appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:[margin-top:-6px]"
      />
    </div>
  )
}

export function SettingsScreen() {
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)

  const sensitivityLabel =
    settings.sensitivity < 0.35 ? 'Relaxed' : settings.sensitivity < 0.7 ? 'Balanced' : 'Strict'

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-2">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-7">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600">
            <Eye size={18} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold">Detection</h3>
            <p className="text-xs text-white/55">How sensitive should the system be?</p>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-end justify-between">
            <label className="label !mb-0">Sensitivity</label>
            <span className="text-sm font-semibold text-white/85">{sensitivityLabel} · {Math.round(settings.sensitivity * 100)}%</span>
          </div>
          <GradientSlider
            value={settings.sensitivity}
            onChange={(v) => updateSettings({ sensitivity: v })}
            gradient="linear-gradient(120deg, #22d3ee, #6366f1, #ec4899)"
          />
          <div className="mt-1 flex justify-between text-[11px] text-white/45">
            <span>Relaxed</span>
            <span>Balanced</span>
            <span>Strict</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div>
            <label className="label">Drowsy closure</label>
            <input
              type="number"
              step={0.1}
              min={0.5}
              max={5}
              value={settings.drowsyClosureSec}
              onChange={(e) => updateSettings({ drowsyClosureSec: parseFloat(e.target.value) || 1.2 })}
              className="input"
            />
            <p className="mt-1 text-[11px] text-white/45">
              Eyes closed for this many seconds = drowsy (sleeping, not blinking).
            </p>
          </div>
          <div>
            <label className="label">Cooldown</label>
            <input
              type="number"
              step={1}
              min={2}
              max={60}
              value={settings.alertCooldownSec}
              onChange={(e) => updateSettings({ alertCooldownSec: parseInt(e.target.value) || 5 })}
              className="input"
            />
            <p className="mt-1 text-[11px] text-white/45">Seconds between repeat alerts.</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
          <div>
            <p className="text-sm font-medium">Demo: trigger on every blink</p>
            <p className="text-xs text-white/50">For testing only — fires the alert on any blink, not just sustained closure.</p>
          </div>
          <Toggle checked={settings.triggerOnBlink} onChange={(b) => updateSettings({ triggerOnBlink: b })} />
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <FlipHorizontal size={16} className="text-cyan-300" />
            <div>
              <p className="text-sm font-medium">Mirror camera</p>
              <p className="text-xs text-white/50">Flip the preview horizontally.</p>
            </div>
          </div>
          <Toggle checked={settings.cameraMirrored} onChange={(b) => updateSettings({ cameraMirrored: b })} />
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card !p-7">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-500">
            <BellRing size={18} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold">Alerts</h3>
            <p className="text-xs text-white/55">How should the system warn you?</p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {[
            { key: 'audioAlerts' as const, label: 'Audio alerts', sub: 'Play a beep pattern on drowsiness.' },
            { key: 'visualAlerts' as const, label: 'Visual alerts', sub: 'Show full-screen red alert UI.' },
            { key: 'vibrationAlerts' as const, label: 'Vibration', sub: 'Buzz on supported devices.' },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
              <div>
                <p className="text-sm font-medium">{row.label}</p>
                <p className="text-xs text-white/50">{row.sub}</p>
              </div>
              <Toggle checked={settings[row.key]} onChange={(b) => updateSettings({ [row.key]: b })} />
            </div>
          ))}
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-end justify-between">
            <label className="label !mb-0 flex items-center gap-2">
              <Volume2 size={14} /> Volume
            </label>
            <span className="text-sm font-semibold text-white/85">{Math.round(settings.volume * 100)}%</span>
          </div>
          <GradientSlider
            value={settings.volume}
            onChange={(v) => updateSettings({ volume: v })}
            gradient="linear-gradient(120deg, #f59e0b, #ef4444)"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            className="btn btn-warning"
            onClick={() => settings.audioAlerts && playAlertPattern(settings.volume)}
          >
            Test sound
          </button>
          <button className="btn btn-ghost">
            <Save size={16} /> Settings auto-save
          </button>
        </div>
      </motion.section>
    </div>
  )
}
