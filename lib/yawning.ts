import { Point3D, YawnData, DrowsinessConfig } from './types'
import { euclideanDistance } from './ear'

// MediaPipe facial landmarks for mouth / lips
export const MOUTH_LANDMARKS = {
  UPPER_LIP_CENTER: 13,
  LOWER_LIP_CENTER: 14,
  UPPER_LIP_LEFT: 82,
  LOWER_LIP_LEFT: 87,
  UPPER_LIP_RIGHT: 312,
  LOWER_LIP_RIGHT: 317,
  LEFT_CORNER: 61,
  RIGHT_CORNER: 291
}

export function calculateMAR(landmarks: Point3D[], width: number, height: number): number {
  const p13 = landmarks[MOUTH_LANDMARKS.UPPER_LIP_CENTER]
  const p14 = landmarks[MOUTH_LANDMARKS.LOWER_LIP_CENTER]
  const p82 = landmarks[MOUTH_LANDMARKS.UPPER_LIP_LEFT]
  const p87 = landmarks[MOUTH_LANDMARKS.LOWER_LIP_LEFT]
  const p312 = landmarks[MOUTH_LANDMARKS.UPPER_LIP_RIGHT]
  const p317 = landmarks[MOUTH_LANDMARKS.LOWER_LIP_RIGHT]
  const p61 = landmarks[MOUTH_LANDMARKS.LEFT_CORNER]
  const p291 = landmarks[MOUTH_LANDMARKS.RIGHT_CORNER]

  if (!p13 || !p14 || !p82 || !p87 || !p312 || !p317 || !p61 || !p291) {
    return 0.2
  }

  const dVerticalCenter = euclideanDistance(p13, p14, width, height)
  const dVerticalLeft = euclideanDistance(p82, p87, width, height)
  const dVerticalRight = euclideanDistance(p312, p317, width, height)
  const dHorizontal = euclideanDistance(p61, p291, width, height)

  if (dHorizontal === 0) return 0

  const avgVertical = (dVerticalCenter + dVerticalLeft + dVerticalRight) / 3
  return avgVertical / dHorizontal
}

export class YawnTracker {
  private mouthOpenStartTime: number | null = null
  private isCurrentlyYawning: boolean = false
  private yawnCount: number = 0
  private recentYawnTimestamps: number[] = []
  private smoothedMar: number = 0.25

  public reset() {
    this.mouthOpenStartTime = null
    this.isCurrentlyYawning = false
  }

  public update(
    rawMar: number,
    isMeshLocked: boolean,
    config: DrowsinessConfig,
    now: number = Date.now()
  ): YawnData {
    if (!isMeshLocked) {
      this.reset()
      return {
        mar: 0.25,
        isYawning: false,
        yawnDurationMs: 0,
        yawnCount: this.yawnCount,
        yawnScore: 0
      }
    }

    // Smooth MAR to prevent single-frame spikes
    this.smoothedMar = 0.7 * rawMar + 0.3 * this.smoothedMar

    // Purge yawns older than 60 seconds from frequency history
    this.recentYawnTimestamps = this.recentYawnTimestamps.filter(t => now - t < 60000)

    const isMouthWideOpen = this.smoothedMar > config.marThreshold
    let yawnDurationMs = 0

    if (isMouthWideOpen) {
      if (!this.mouthOpenStartTime) {
        this.mouthOpenStartTime = now
      }
      yawnDurationMs = now - this.mouthOpenStartTime

      // Only classify as a yawn once mouth has been wide open for > 1.2s
      // This filters out rapid mouth openings from talking or chewing
      if (yawnDurationMs >= config.yawnMinDurationMs) {
        this.isCurrentlyYawning = true
      }
    } else {
      if (this.isCurrentlyYawning) {
        // Yawn just completed
        this.yawnCount += 1
        this.recentYawnTimestamps.push(now)
        this.isCurrentlyYawning = false
      }
      this.mouthOpenStartTime = null
      yawnDurationMs = 0
    }

    // Calculate Yawn fatigue score (0 - 100)
    // Combines active yawn duration + frequency of recent yawns in last 60 seconds
    let yawnScore = 0
    if (this.isCurrentlyYawning) {
      // Active yawn score ramps from 40 to 85 as yawn progresses
      const durationFactor = Math.min(1.0, (yawnDurationMs - config.yawnMinDurationMs) / 2000)
      yawnScore = Math.round(45 + durationFactor * 40)
    }

    // Add baseline fatigue from recent yawn count (e.g. 2+ yawns in 1 minute indicates fatigue)
    const recentFrequencyBoost = Math.min(40, this.recentYawnTimestamps.length * 15)
    yawnScore = Math.min(90, Math.max(yawnScore, recentFrequencyBoost))

    return {
      mar: Math.round(this.smoothedMar * 1000) / 1000,
      isYawning: this.isCurrentlyYawning,
      yawnDurationMs,
      yawnCount: this.yawnCount,
      yawnScore
    }
  }
}
