# DrowsyGuard — Edge AI Driver Drowsiness Detection System

A browser-based, **on-device** driver drowsiness detector. Watches the driver's
eyes through a webcam in real time and raises an immediate multi-modal alert
when the driver shows signs of falling asleep — without uploading any video
anywhere.

This is a working demonstration of an **Edge AI** safety system: capture,
inference, decision and alerting all happen locally in the browser.

---

## Demo (60 seconds)

1. `npm install && npm run dev` → open the local URL Vite prints.
2. On the **Start** screen, enter your name and a vehicle ID, click *Start Monitoring*.
3. Allow camera access when the browser prompts (one-time).
4. Wait ~3 s while the face-detection models download from a CDN (cached after first run).
5. The **Monitoring** screen draws a face box + eye contours over your live video.
6. Close your eyes and hold for ~1.5 s — the eye-state metric goes red, the
   closure-timer bar fills, and a full-screen red **DROWSINESS DETECTED** alert
   takes over with beeping audio.
7. Click *I'm awake* → check the **Report** screen for fatigue-over-time charts
   and the alert log.

---

## Why Edge AI?

| Property            | Cloud AI                      | DrowsyGuard (Edge AI)                |
| ------------------- | ----------------------------- | ------------------------------------ |
| Where the model runs | Remote GPU server             | Local browser (WebGL via TensorFlow.js) |
| Where video goes    | Uploaded over the network     | **Never leaves the browser**         |
| Latency             | 200 – 800 ms round trip       | < 50 ms per frame                    |
| Internet required   | Yes                           | No (after first model load)          |
| Privacy             | Footage on a third-party server | 100 % local                        |

For a system whose one job is *wake the driver up before they crash*, only
Edge AI is acceptable.

---

## How drowsiness is detected

Per frame, four independent fatigue signals are computed and fused into a
single **fatigue score (0 – 100)**.

1. **Face & eye localisation** — [face-api.js](https://github.com/justadudewhohacks/face-api.js)
   (TinyFaceDetector + 68-point face-landmark model) running in WebGL.

2. **Eye Aspect Ratio (EAR)** — classical Soukupová & Čech formula on the
   6 eye landmarks:
   ```
   EAR = (||p2 − p6|| + ||p3 − p5||) / (2 · ||p1 − p4||)
   ```
   Open eye → EAR ≈ 0.25–0.35; closed eye → ≈ 0.10–0.20.
   Averaged across both eyes, smoothed with an EMA, and classified into
   **open / partial / closed** against a sensitivity-driven threshold
   (0.18 – 0.28).

3. **Blink detection** — a closure of 2–12 frames bracketed by open frames
   counts as a blink. The system tracks blinks-per-minute (healthy waking
   range is ≈ 12–24).

4. **PERCLOS** — percentage of eyelid closure over a rolling 30-second
   window. The de facto industry-standard fatigue metric. > 55 % strongly
   indicates sleep onset.

5. **Head-pose droop** — nose-tip vs jaw-centre landmarks estimate head
   pitch; sustained downward tilt accumulates a droop score.

6. **Fused fatigue score**
   ```
   fatigue = 0.45·PERCLOS + 0.35·closure_duration + 0.20·head_droop + blink_irregularity
   ```

**Alert decision** — fires when any of:
- Eyes fully closed for ≥ `drowsyClosureSec` (default 1.2 s)
- Fatigue score > 0.75
- PERCLOS > 0.55

A configurable cooldown (default 8 s) prevents alert spam.

---

## The 7 screens

| #   | Screen          | Role                                                                                                       |
| --- | --------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | **Start**       | Driver name + vehicle ID, large gradient CTAs.                                                             |
| 2   | **Instructions**| 6 numbered setup steps with emoji icons.                                                                   |
| 3   | **Monitoring**  | Live webcam with face-box + eye-contour overlay, EAR / blinks / PERCLOS, fatigue gauge, eye-closure timer. |
| 4   | **Alert**       | Full-screen red alarm — pulsing rings, beeping audio, vibration, action buttons.                           |
| 5   | **Report**      | Recharts analytics — fatigue area chart, blink line chart, eye-state pie, alert bars, event log.           |
| 6   | **Settings**    | Sensitivity slider, drowsy-closure threshold, cooldown, audio/visual/vibration toggles, volume.            |
| 7   | **System Status**| Hardware tiles, runnable diagnostic suite (browser/camera/audio/models/storage), live log.                |

---

## Tech stack

- **Vite + React 19 + TypeScript** — build, type safety, concurrent rendering
- **Tailwind CSS** — gradient-heavy UI without writing CSS
- **Framer Motion** — screen transitions, alert pulse rings
- **Recharts** — analytics charts
- **Zustand** — global state (driver, settings, samples, alerts)
- **face-api.js** (on TensorFlow.js + WebGL) — in-browser face detection + 68-point landmarks
- **Web Audio API** — generated beep tones (no audio files)
- **lucide-react** — icons

---

## Project layout

```
src/
├── App.tsx                       routes between 7 screens with animated transitions
├── main.tsx                      React entry
├── index.css                     Tailwind + design tokens + glassmorphism utilities
│
├── store/
│   └── appStore.ts               Zustand store (driver, settings, samples, alerts)
│
├── detection/                    ← the AI core
│   ├── ear.ts                    EAR math + classification
│   ├── useCamera.ts              getUserMedia hook (start/stop webcam)
│   └── useDrowsinessDetector.ts  main loop: face-api → EAR → PERCLOS → fatigue → alert
│
├── components/
│   ├── Sidebar.tsx               desktop navigation (gradient icons)
│   ├── TopBar.tsx                screen title + session indicator
│   └── FatigueGauge.tsx          custom SVG 0-100 gauge
│
├── screens/
│   ├── StartScreen.tsx
│   ├── MonitoringScreen.tsx
│   ├── InstructionsScreen.tsx
│   ├── AlertScreen.tsx
│   ├── ReportScreen.tsx
│   ├── SettingsScreen.tsx
│   └── SystemStatusScreen.tsx
│
└── utils/
    └── sound.ts                  Web Audio beep / alert pattern
```

---

## Run it locally

Requirements: Node 20+ and a modern Chromium-based browser (camera + WebGL2).

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production bundle in dist/
npm run preview      # serve the production build
```

The face-detection model files (~200 KB total) are loaded from a CDN on first
run, then cached by the browser — after that the app works fully offline.

---

## Settings worth knowing

| Setting              | Default | What it does                                                              |
| -------------------- | ------- | ------------------------------------------------------------------------- |
| `sensitivity`        | 0.6     | Drives the EAR threshold (0.18 → 0.28). Higher = closes more readily.     |
| `drowsyClosureSec`   | 1.2 s   | How long eyes must be fully closed before an alert fires.                 |
| `alertCooldownSec`   | 8 s     | Minimum gap between repeat alerts.                                        |
| `audioAlerts`        | true    | Web Audio beep pattern on alert.                                          |
| `visualAlerts`       | true    | Auto-route to the red full-screen Alert screen.                           |
| `vibrationAlerts`    | false   | `navigator.vibrate` on supported devices.                                 |
| `cameraMirrored`     | true    | Flip the preview horizontally.                                            |
| `triggerOnBlink`     | false   | Demo mode — fires the alert on *any* blink. Off by default.               |

---

## Status

Built as an Edge AI lab project (Experiment 1: SDLC vs Agile context).
Production-grade as a demonstration; not certified for real-world automotive
deployment.
