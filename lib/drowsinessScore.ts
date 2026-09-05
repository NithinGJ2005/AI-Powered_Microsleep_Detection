import { EarData, HeadPoseData, YawnData, DrowsinessConfig, DrowsinessState } from './types'

export interface FusionResult {
  drowsinessScore: number
  state: DrowsinessState
  alertLevel: 0 | 1 | 2 | 3 // 0: none, 1: mild, 2: high, 3: microsleep alarm
}

export function computeCombinedDrowsinessScore(
  ear: EarData,
  headPose: HeadPoseData,
  yawn: YawnData,
  isMeshLocked: boolean,
  isFaceDetected: boolean,
  config: DrowsinessConfig
): FusionResult {
  // 1. Loss of tracking or searching conditions
  if (!isFaceDetected) {
    return {
      drowsinessScore: 0,
      state: 'no-face',
      alertLevel: 0
    }
  }

  if (!isMeshLocked) {
    return {
      drowsinessScore: 0,
      state: 'searching',
      alertLevel: 0
    }
  }

  // 2. Absolute safety override:
  // Continuous eye closure exceeding microsleep duration (>= 1.0s) immediately commands level 3 alarm!
  if (ear.closureDurationMs >= config.microsleepClosureDurationMs) {
    return {
      drowsinessScore: 100,
      state: 'microsleep',
      alertLevel: 3
    }
  }

  // 3. Multi-signal weighted fusion:
  // Combines eye closure duration, head drop pitch, and yawning frequency
  const weightedScore = (
    config.weights.ear * ear.earScore +
    config.weights.headPose * headPose.headPoseScore +
    config.weights.yawn * yawn.yawnScore
  )

  // Compound synergy: if both head is dropping AND prolonged eye closure is occurring,
  // fatigue risk multiplies
  let compoundBonus = 0
  if (ear.isClosed && headPose.isHeadDropping) {
    compoundBonus += 15
  }
  if (yawn.isYawning && ear.isClosed) {
    compoundBonus += 10
  }

  const finalScore = Math.min(100, Math.max(0, Math.round(weightedScore + compoundBonus)))

  // 4. State categorization & Alert Levels
  let state: DrowsinessState = 'awake'
  let alertLevel: 0 | 1 | 2 | 3 = 0

  if (finalScore >= config.scoreThresholds.microsleepMin && ear.isClosed) {
    state = 'microsleep'
    alertLevel = 3
  } else if (finalScore >= config.scoreThresholds.highDrowsyMax) {
    state = 'high-drowsiness'
    alertLevel = 2
  } else if (finalScore >= config.scoreThresholds.awakeMax) {
    state = 'drowsy'
    alertLevel = 1
  } else {
    state = 'awake'
    alertLevel = 0
  }

  return {
    drowsinessScore: finalScore,
    state,
    alertLevel
  }
}
