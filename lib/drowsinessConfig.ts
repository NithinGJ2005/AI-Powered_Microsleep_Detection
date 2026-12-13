import { DrowsinessConfig, OpenCvConfig } from './types'

export const DEFAULT_DROWSINESS_CONFIG: DrowsinessConfig = {
  // Multi-signal weighted fusion:
  // EAR is primary (50%), Head Pose indicates nodding off (25%), Yawning indicates fatigue buildup (25%)
  weights: {
    ear: 0.50,
    headPose: 0.25,
    yawn: 0.25
  },

  // EAR parameters
  earThreshold: 0.24,
  normalBlinkMaxDurationMs: 350,   // Typical human blink is 100-300ms. Filtered out from alert system.
  drowsyClosureMinDurationMs: 400, // Eyes closed for 400ms - 1000ms triggers drowsiness warning.
  microsleepClosureDurationMs: 1000, // Eyes closed continuously for >= 1.0s is definitive microsleep.

  // Head Pose parameters (Pitch angle in degrees)
  // Negative pitch = head drooping / nodding downward toward chest
  headDropPitchThreshold: -16,     // Pitch angle below -16 deg indicates downward head drop
  headDropMinDurationMs: 600,      // Sustained downward pitch > 600ms contributes to fatigue score

  // Yawning (MAR) parameters
  marThreshold: 0.58,              // Mouth Aspect Ratio > 0.58 indicates wide open mouth
  yawnMinDurationMs: 1200,         // Mouth open continuously for > 1.2s filters out normal speech/talking

  // Combined score classifications (0 - 100 scale)
  scoreThresholds: {
    awakeMax: 30,       // 0 - 30: Alert / Awake
    mildDrowsyMax: 60,  // 30 - 60: Mild Drowsiness (Level 1 Alert)
    highDrowsyMax: 80,  // 60 - 80: High Drowsiness (Level 2 Alert)
    microsleepMin: 80   // 80 - 100: Microsleep Hazard (Level 3 Alarm)
  }
}

export const DEFAULT_OPENCV_CONFIG: OpenCvConfig = {
  enabled: true,
  claheClipLimit: 2.5,
  claheGridSize: 8,
  denoise: true,
  showProcessedFeed: false // Can be toggled in UI to inspect CLAHE enhanced feed
}
