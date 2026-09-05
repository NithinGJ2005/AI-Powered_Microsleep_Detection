import { Point3D, EarData, DrowsinessConfig } from './types'

export const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144]
export const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380]

export function euclideanDistance(p1: Point3D, p2: Point3D, width: number, height: number): number {
  const dx = (p1.x - p2.x) * width
  const dy = (p1.y - p2.y) * height
  return Math.hypot(dx, dy)
}

export function calculateSingleEyeEAR(landmarks: Point3D[], eyeIndices: number[], width: number, height: number): number {
  const p1 = landmarks[eyeIndices[0]]
  const p2 = landmarks[eyeIndices[1]]
  const p3 = landmarks[eyeIndices[2]]
  const p4 = landmarks[eyeIndices[3]]
  const p5 = landmarks[eyeIndices[4]]
  const p6 = landmarks[eyeIndices[5]]

  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0.35

  const dVertical1 = euclideanDistance(p2, p6, width, height)
  const dVertical2 = euclideanDistance(p3, p5, width, height)
  const dHorizontal = euclideanDistance(p1, p4, width, height)

  if (dHorizontal === 0) return 0
  return (dVertical1 + dVertical2) / (2 * dHorizontal)
}

export function calculateAverageEAR(landmarks: Point3D[], width: number, height: number): { ear: number; leftEar: number; rightEar: number } {
  const leftEar = calculateSingleEyeEAR(landmarks, LEFT_EYE_INDICES, width, height)
  const rightEar = calculateSingleEyeEAR(landmarks, RIGHT_EYE_INDICES, width, height)
  const ear = (leftEar + rightEar) / 2
  return { ear, leftEar, rightEar }
}

export class TemporalEarTracker {
  private eyeClosedStartTime: number | null = null
  private lastTransitionTime: number = Date.now()
  private isCurrentlyClosed: boolean = false
  private blinkCount: number = 0
  private prolongedClosureCount: number = 0
  private smoothedEar: number = 0.35

  public reset() {
    this.eyeClosedStartTime = null
    this.isCurrentlyClosed = false
  }

  public update(
    rawEar: number,
    isMeshLocked: boolean,
    config: DrowsinessConfig,
    now: number = Date.now()
  ): EarData {
    // If mesh is not locked or lost tracking, reset closed timer to prevent false alarms
    if (!isMeshLocked) {
      this.reset()
      return {
        ear: 0.35,
        isClosed: false,
        closureDurationMs: 0,
        blinkCount: this.blinkCount,
        prolongedClosureCount: this.prolongedClosureCount,
        earScore: 0
      }
    }

    // Exponential moving average to dampen instantaneous single-frame landmark flicker
    this.smoothedEar = 0.75 * rawEar + 0.25 * this.smoothedEar

    const isClosed = this.smoothedEar < config.earThreshold
    let closureDurationMs = 0

    if (isClosed) {
      if (!this.isCurrentlyClosed) {
        // Eyes just transitioned to closed
        this.isCurrentlyClosed = true
        this.eyeClosedStartTime = now
        this.lastTransitionTime = now
      }
      closureDurationMs = now - (this.eyeClosedStartTime || now)
    } else {
      if (this.isCurrentlyClosed) {
        // Eyes just transitioned from closed to open
        const previousClosedDuration = now - (this.eyeClosedStartTime || now)
        this.isCurrentlyClosed = false
        this.eyeClosedStartTime = null
        this.lastTransitionTime = now

        // Check if this was a normal rapid blink (e.g. 80ms - 350ms)
        if (previousClosedDuration >= 80 && previousClosedDuration <= config.normalBlinkMaxDurationMs) {
          this.blinkCount += 1
        } else if (previousClosedDuration > config.drowsyClosureMinDurationMs) {
          this.prolongedClosureCount += 1
        }
      }
      closureDurationMs = 0
    }

    // Compute EAR-specific contribution score (0 - 100)
    // 1. Normal blinks (< 350ms) produce 0 score
    // 2. Closure between 400ms and 1000ms ramps smoothly from 20 to 80
    // 3. Closure >= 1000ms hits 100 (microsleep)
    let earScore = 0
    if (isClosed && closureDurationMs > config.normalBlinkMaxDurationMs) {
      if (closureDurationMs >= config.microsleepClosureDurationMs) {
        earScore = 100
      } else {
        const progress = (closureDurationMs - config.normalBlinkMaxDurationMs) / 
          (config.microsleepClosureDurationMs - config.normalBlinkMaxDurationMs)
        earScore = Math.min(100, Math.round(25 + progress * 70))
      }
    }

    return {
      ear: this.smoothedEar,
      isClosed,
      closureDurationMs,
      blinkCount: this.blinkCount,
      prolongedClosureCount: this.prolongedClosureCount,
      earScore
    }
  }
}
