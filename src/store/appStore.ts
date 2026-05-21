import { create } from 'zustand'

export type ScreenId =
  | 'start'
  | 'monitoring'
  | 'instructions'
  | 'alert'
  | 'report'
  | 'settings'
  | 'status'

export type EyeState = 'open' | 'partial' | 'closed' | 'unknown'

export interface DetectionSample {
  t: number
  ear: number
  eyeState: EyeState
  blinkRate: number
  fatigueScore: number
  headPitch: number
}

export interface AlertEvent {
  t: number
  reason: string
  severity: 'low' | 'medium' | 'high'
}

export interface Settings {
  sensitivity: number
  audioAlerts: boolean
  visualAlerts: boolean
  vibrationAlerts: boolean
  volume: number
  alertCooldownSec: number
  alertDelaySec: number
  cameraMirrored: boolean
  triggerOnBlink: boolean
  drowsyClosureSec: number
}

export interface DriverProfile {
  driverName: string
  vehicleId: string
  startedAt: number | null
}

interface AppState {
  screen: ScreenId
  navigate: (s: ScreenId) => void

  driver: DriverProfile
  setDriver: (d: Partial<DriverProfile>) => void
  startSession: () => void
  endSession: () => void

  settings: Settings
  updateSettings: (s: Partial<Settings>) => void

  samples: DetectionSample[]
  pushSample: (s: DetectionSample) => void
  clearSamples: () => void

  alerts: AlertEvent[]
  pushAlert: (a: AlertEvent) => void

  blinkCount: number
  incrementBlink: () => void

  modelsReady: boolean
  setModelsReady: (b: boolean) => void

  cameraOn: boolean
  setCameraOn: (b: boolean) => void
}

const MAX_SAMPLES = 600

export const useAppStore = create<AppState>((set) => ({
  screen: 'start',
  navigate: (screen) => set({ screen }),

  driver: { driverName: '', vehicleId: '', startedAt: null },
  setDriver: (d) => set((s) => ({ driver: { ...s.driver, ...d } })),
  startSession: () =>
    set((s) => ({
      driver: { ...s.driver, startedAt: Date.now() },
      samples: [],
      alerts: [],
      blinkCount: 0,
    })),
  endSession: () => set((s) => ({ driver: { ...s.driver, startedAt: null } })),

  settings: {
    sensitivity: 0.6,
    audioAlerts: true,
    visualAlerts: true,
    vibrationAlerts: false,
    volume: 0.7,
    alertCooldownSec: 8,
    alertDelaySec: 1.5,
    cameraMirrored: true,
    triggerOnBlink: false,
    drowsyClosureSec: 1.2,
  },
  updateSettings: (s) =>
    set((state) => ({ settings: { ...state.settings, ...s } })),

  samples: [],
  pushSample: (sample) =>
    set((s) => {
      const next = s.samples.length >= MAX_SAMPLES ? s.samples.slice(1) : s.samples
      return { samples: [...next, sample] }
    }),
  clearSamples: () => set({ samples: [] }),

  alerts: [],
  pushAlert: (a) => set((s) => ({ alerts: [...s.alerts, a] })),

  blinkCount: 0,
  incrementBlink: () => set((s) => ({ blinkCount: s.blinkCount + 1 })),

  modelsReady: false,
  setModelsReady: (b) => set({ modelsReady: b }),

  cameraOn: false,
  setCameraOn: (b) => set({ cameraOn: b }),
}))
