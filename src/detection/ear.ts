import type * as faceapi from 'face-api.js'

type Pt = faceapi.Point | { x: number; y: number }

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export function eyeAspectRatio(eye: Pt[]): number {
  if (eye.length < 6) return 1
  const v1 = dist(eye[1], eye[5])
  const v2 = dist(eye[2], eye[4])
  const h = dist(eye[0], eye[3])
  if (h === 0) return 1
  return (v1 + v2) / (2 * h)
}

export function classifyEAR(ear: number, threshold: number) {
  if (ear < threshold) return 'closed'
  if (ear < threshold * 1.12) return 'partial'
  return 'open'
}
