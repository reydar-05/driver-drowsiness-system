import { motion } from 'framer-motion'
import { Activity, CheckCircle2, Cpu, Globe, HardDrive, Mic, MonitorSmartphone, PlayCircle, Wifi, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../store/appStore'

interface LogEntry {
  t: number
  level: 'info' | 'ok' | 'warn' | 'error'
  msg: string
}

interface DiagResult {
  name: string
  status: 'pending' | 'pass' | 'fail'
  detail?: string
}

const initialDiags: DiagResult[] = [
  { name: 'Browser support', status: 'pending' },
  { name: 'Camera availability', status: 'pending' },
  { name: 'Audio output', status: 'pending' },
  { name: 'Detection models', status: 'pending' },
  { name: 'Local storage', status: 'pending' },
]

export function SystemStatusScreen() {
  const modelsReady = useAppStore((s) => s.modelsReady)
  const samples = useAppStore((s) => s.samples)
  const cameraOn = useAppStore((s) => s.cameraOn)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [diags, setDiags] = useState<DiagResult[]>(initialDiags)
  const [running, setRunning] = useState(false)
  const memUsage = useMemoryUsage()

  const log = (level: LogEntry['level'], msg: string) =>
    setLogs((l) => [...l, { t: Date.now(), level, msg }].slice(-200))

  useEffect(() => {
    log('info', 'System status panel opened')
    log('info', `User agent: ${navigator.userAgent.slice(0, 80)}…`)
  }, [])

  const runTests = async () => {
    setRunning(true)
    setDiags(initialDiags)
    setLogs([])
    log('info', 'Starting diagnostics…')

    const update = (i: number, status: DiagResult['status'], detail?: string) =>
      setDiags((prev) => prev.map((d, idx) => (idx === i ? { ...d, status, detail } : d)))

    await wait(300)
    const supportsWebGL = !!document.createElement('canvas').getContext('webgl2')
    const supportsWASM = typeof WebAssembly !== 'undefined'
    const ok0 = supportsWebGL && supportsWASM
    update(0, ok0 ? 'pass' : 'fail', `WebGL2 ${supportsWebGL ? 'OK' : 'missing'} · WASM ${supportsWASM ? 'OK' : 'missing'}`)
    log(ok0 ? 'ok' : 'error', `Browser support ${ok0 ? 'OK' : 'failed'}`)

    await wait(300)
    try {
      const devs = await navigator.mediaDevices?.enumerateDevices?.()
      const cams = devs?.filter((d) => d.kind === 'videoinput').length ?? 0
      update(1, cams > 0 ? 'pass' : 'fail', `${cams} camera(s) detected`)
      log(cams > 0 ? 'ok' : 'warn', `Camera devices: ${cams}`)
    } catch {
      update(1, 'fail', 'enumerateDevices failed')
      log('error', 'Could not enumerate cameras')
    }

    await wait(300)
    const audioOK = typeof window.AudioContext !== 'undefined' || typeof (window as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined'
    update(2, audioOK ? 'pass' : 'fail', audioOK ? 'AudioContext available' : 'No AudioContext')
    log(audioOK ? 'ok' : 'error', `Audio output ${audioOK ? 'ready' : 'unavailable'}`)

    await wait(300)
    update(3, modelsReady ? 'pass' : 'fail', modelsReady ? 'TinyFaceDetector + 68-pt landmarks loaded' : 'Models not yet loaded — open Monitoring once')
    log(modelsReady ? 'ok' : 'warn', `Detection models ${modelsReady ? 'loaded' : 'not loaded'}`)

    await wait(300)
    try {
      localStorage.setItem('__drowsy_test', '1')
      localStorage.removeItem('__drowsy_test')
      update(4, 'pass', 'localStorage writable')
      log('ok', 'Local storage OK')
    } catch {
      update(4, 'fail', 'localStorage blocked')
      log('error', 'Local storage blocked')
    }

    log('info', 'Diagnostics complete.')
    setRunning(false)
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[1.1fr_1fr]">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-7">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-semibold">Hardware & runtime</h3>
            <p className="text-sm text-white/55">Live snapshot of the system DrowsyGuard runs on.</p>
          </div>
          <span className="chip bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20">
            <Activity size={12} /> Online
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <HwTile icon={Cpu} label="CPU cores" value={`${navigator.hardwareConcurrency ?? '—'}`} tint="from-indigo-500 to-fuchsia-500" />
          <HwTile icon={HardDrive} label="JS heap" value={memUsage} tint="from-emerald-500 to-teal-600" />
          <HwTile icon={MonitorSmartphone} label="Display" value={`${window.screen.width}×${window.screen.height}`} tint="from-amber-400 to-orange-500" />
          <HwTile icon={Wifi} label="Network" value={navigator.onLine ? 'Connected' : 'Offline'} tint="from-cyan-400 to-blue-500" />
          <HwTile icon={Mic} label="Camera" value={cameraOn ? 'Streaming' : 'Idle'} tint="from-rose-500 to-pink-600" />
          <HwTile icon={Globe} label="Locale" value={navigator.language} tint="from-violet-500 to-purple-600" />
        </div>

        <div className="mt-6 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Detection models</p>
            <span className={`chip ring-1 ${modelsReady ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30' : 'bg-amber-500/15 text-amber-300 ring-amber-400/30'}`}>
              {modelsReady ? 'Loaded' : 'Not loaded'}
            </span>
          </div>
          <p className="mt-2 text-xs text-white/55">
            face-api.js · TinyFaceDetector + 68-point face landmarks (tiny). Loaded from CDN on first use,
            then cached locally by your browser.
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Telemetry buffer</p>
            <span className="text-sm font-semibold text-white/85">{samples.length} samples</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
              style={{ width: `${Math.min(100, (samples.length / 600) * 100)}%` }}
            />
          </div>
        </div>
      </motion.section>

      <div className="space-y-6">
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">Diagnostics</h3>
            <button className="btn btn-primary !py-2 !px-4 text-sm" onClick={runTests} disabled={running}>
              <PlayCircle size={16} /> {running ? 'Running…' : 'Run system test'}
            </button>
          </div>
          <ul className="mt-4 space-y-2">
            {diags.map((d) => (
              <li key={d.name} className="flex items-center justify-between rounded-lg bg-white/5 p-3 ring-1 ring-white/5">
                <div className="flex items-center gap-2 text-sm">
                  {d.status === 'pass' ? (
                    <CheckCircle2 size={16} className="text-emerald-400" />
                  ) : d.status === 'fail' ? (
                    <XCircle size={16} className="text-rose-400" />
                  ) : (
                    <span className={`h-3 w-3 rounded-full ${running ? 'animate-pulse bg-amber-400' : 'bg-white/20'}`} />
                  )}
                  <span>{d.name}</span>
                </div>
                <span className="text-xs text-white/50">{d.detail ?? '—'}</span>
              </li>
            ))}
          </ul>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card !p-6">
          <h3 className="font-display text-lg font-semibold">Diagnostic log</h3>
          <div className="mt-3 max-h-72 overflow-auto scrollbar-thin font-mono text-xs">
            {logs.length === 0 ? (
              <p className="py-3 text-center text-white/40">No log entries yet — run a test.</p>
            ) : (
              <ul className="space-y-1">
                {logs.map((l, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-white/40">{new Date(l.t).toLocaleTimeString()}</span>
                    <span
                      className={
                        l.level === 'error'
                          ? 'text-rose-400'
                          : l.level === 'warn'
                            ? 'text-amber-300'
                            : l.level === 'ok'
                              ? 'text-emerald-300'
                              : 'text-cyan-300'
                      }
                    >
                      [{l.level.toUpperCase()}]
                    </span>
                    <span className="text-white/80">{l.msg}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.section>
      </div>
    </div>
  )
}

function HwTile({
  icon: Icon,
  label,
  value,
  tint,
}: {
  icon: React.ComponentType<{ size?: number }>
  label: string
  value: string
  tint: string
}) {
  return (
    <div className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className={`grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br ${tint}`}>
        <Icon size={16} />
      </div>
      <p className="mt-3 text-[11px] uppercase tracking-widest text-white/45">{label}</p>
      <p className="mt-0.5 font-display text-base font-semibold">{value}</p>
    </div>
  )
}

function useMemoryUsage() {
  const [val, setVal] = useState('—')
  const intRef = useRef<number | null>(null)
  useEffect(() => {
    const tick = () => {
      const perf = performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }
      if (perf.memory) {
        const mb = (perf.memory.usedJSHeapSize / 1024 / 1024).toFixed(0)
        const limitMb = (perf.memory.jsHeapSizeLimit / 1024 / 1024).toFixed(0)
        setVal(`${mb} / ${limitMb} MB`)
      } else {
        setVal('Unavailable')
      }
    }
    tick()
    intRef.current = window.setInterval(tick, 1500)
    return () => {
      if (intRef.current) clearInterval(intRef.current)
    }
  }, [])
  return val
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
