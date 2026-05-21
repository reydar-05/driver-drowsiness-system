let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function playBeep(volume = 0.7, frequency = 880, durationMs = 220) {
  const c = getCtx()
  if (!c) return
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = frequency
  gain.gain.value = 0
  osc.connect(gain).connect(c.destination)
  const t0 = c.currentTime
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.02)
  gain.gain.linearRampToValueAtTime(0, t0 + durationMs / 1000)
  osc.start(t0)
  osc.stop(t0 + durationMs / 1000 + 0.02)
}

export function playAlertPattern(volume = 0.7) {
  playBeep(volume, 880, 200)
  setTimeout(() => playBeep(volume, 660, 200), 240)
  setTimeout(() => playBeep(volume, 880, 200), 480)
}
