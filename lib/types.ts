export type DrowsinessState = 
  | 'awake' 
  | 'drowsy' 
  | 'high-drowsiness' 
  | 'microsleep' 
  | 'searching' 
  | 'no-face'

export interface Point3D {
  x: number
  y: number
  z?: number
}

export interface EarData {
  ear: number
  isClosed: boolean
  closureDurationMs: number
  blinkCount: number
  prolongedClosureCount: number
  earScore: number // 0 - 100
}

export interface HeadPoseData {
  pitch: number // degrees (+ looking up, - looking down/head drop)
  yaw: number   // degrees (- left, + right)
  roll: number  // degrees (- tilt left, + tilt right)
  isHeadDropping: boolean
  headDropDurationMs: number
  headPoseScore: number // 0 - 100
}

export interface YawnData {
  mar: number // Mouth Aspect Ratio
  isYawning: boolean
  yawnDurationMs: number
  yawnCount: number
  yawnScore: number // 0 - 100
}

export interface DrowsinessMetrics {
  drowsinessScore: number // 0 - 100
  ear: EarData
  headPose: HeadPoseData
  yawn: YawnData
  isMeshLocked: boolean
  isFaceDetected: boolean
  state: DrowsinessState
  fps: number
  lightingCondition: 'low' | 'normal' | 'high'
  openCvActive: boolean
}

export interface DrowsinessConfig {
  // Weights for combined score (must sum to 1.0)
  weights: {
    ear: number
    headPose: number
    yawn: number
  }
  // EAR settings
  earThreshold: number
  normalBlinkMaxDurationMs: number  // blinks shorter than this (e.g. 350ms) are normal
  drowsyClosureMinDurationMs: number // > 400ms indicates drowsy eye closure
  microsleepClosureDurationMs: number // > 1000ms triggers microsleep alert
  // Head Pose settings
  headDropPitchThreshold: number     // pitch below this (e.g. -16 deg) indicates head dropping forward
  headDropMinDurationMs: number      // sustained head drop for > 600ms
  // Yawning settings
  marThreshold: number               // MAR above this (e.g. 0.58) indicates open mouth
  yawnMinDurationMs: number          // mouth open > 1200ms differentiates yawning from speaking
  // Score thresholds for state categorization
  scoreThresholds: {
    awakeMax: number        // 0 - 30
    mildDrowsyMax: number   // 30 - 60
    highDrowsyMax: number   // 60 - 80
    microsleepMin: number   // 80 - 100
  }
}

export interface OpenCvConfig {
  enabled: boolean
  claheClipLimit: number
  claheGridSize: number
  denoise: boolean
  showProcessedFeed: boolean
}
