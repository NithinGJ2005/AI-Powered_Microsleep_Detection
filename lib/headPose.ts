import { Point3D, HeadPoseData, DrowsinessConfig } from './types'

// Key facial landmark indices for head pose geometry
export const HEAD_POSE_LANDMARKS = {
  NOSE_TIP: 1,
  CHIN: 152,
  GLABELLA: 9,      // Midpoint between eyebrows
  LEFT_EYE_OUTER: 33,
  RIGHT_EYE_OUTER: 263,
  LEFT_MOUTH: 61,
  RIGHT_MOUTH: 291
}

export function estimateHeadPose(landmarks: Point3D[]): { pitch: number; yaw: number; roll: number } {
  const nose = landmarks[HEAD_POSE_LANDMARKS.NOSE_TIP]
  const chin = landmarks[HEAD_POSE_LANDMARKS.CHIN]
  const glabella = landmarks[HEAD_POSE_LANDMARKS.GLABELLA]
  const leftEye = landmarks[HEAD_POSE_LANDMARKS.LEFT_EYE_OUTER]
  const rightEye = landmarks[HEAD_POSE_LANDMARKS.RIGHT_EYE_OUTER]

  if (!nose || !chin || !glabella || !leftEye || !rightEye) {
    return { pitch: 0, yaw: 0, roll: 0 }
  }

  // 1. Roll: lateral tilt in 2D image plane (between left and right eyes)
  const dX_eyes = rightEye.x - leftEye.x
  const dY_eyes = rightEye.y - leftEye.y
  const rollRad = Math.atan2(dY_eyes, dX_eyes)
  const roll = (rollRad * 180) / Math.PI

  // 2. Yaw: horizontal turning left or right
  // Ratio of nose offset from eye midpoint
  const eyeMidX = (leftEye.x + rightEye.x) / 2
  const eyeDist = Math.hypot(dX_eyes, dY_eyes)
  const noseOffsetX = (nose.x - eyeMidX) / (eyeDist || 1)
  const yaw = Math.max(-60, Math.min(60, noseOffsetX * 85))

  // 3. Pitch: vertical tilt (head dropping forward vs looking up)
  // Utilizes normalized 3D z-depth differences between glabella and chin
  const glabellaZ = glabella.z ?? 0
  const chinZ = chin.z ?? 0
  const deltaZ = chinZ - glabellaZ
  const deltaY = chin.y - glabella.y

  // When head drops forward (nodding off):
  // Glabella moves closer (more negative z), Chin moves back (more positive z), deltaZ increases
  const pitchRad = Math.atan2(-deltaZ * 1.6, deltaY)
  const pitch = (pitchRad * 180) / Math.PI

  return {
    pitch: Math.round(pitch * 10) / 10,
    yaw: Math.round(yaw * 10) / 10,
    roll: Math.round(roll * 10) / 10
  }
}

export class HeadPoseTracker {
  private headDropStartTime: number | null = null
  private smoothedPitch: number = 0
  private smoothedYaw: number = 0
  private smoothedRoll: number = 0

  public reset() {
    this.headDropStartTime = null
    this.smoothedPitch = 0
    this.smoothedYaw = 0
    this.smoothedRoll = 0
  }

  public update(
    landmarks: Point3D[] | null,
    isMeshLocked: boolean,
    config: DrowsinessConfig,
    now: number = Date.now()
  ): HeadPoseData {
    if (!isMeshLocked || !landmarks) {
      this.reset()
      return {
        pitch: 0,
        yaw: 0,
        roll: 0,
        isHeadDropping: false,
        headDropDurationMs: 0,
        headPoseScore: 0
      }
    }

    const { pitch, yaw, roll } = estimateHeadPose(landmarks)

    // Smooth angles with exponential moving average to filter jitter
    this.smoothedPitch = 0.7 * pitch + 0.3 * this.smoothedPitch
    this.smoothedYaw = 0.7 * yaw + 0.3 * this.smoothedYaw
    this.smoothedRoll = 0.7 * roll + 0.3 * this.smoothedRoll

    // Head dropping detected when pitch angle is below downward threshold (e.g. -16 deg)
    const isHeadDropping = this.smoothedPitch < config.headDropPitchThreshold
    let headDropDurationMs = 0

    if (isHeadDropping) {
      if (!this.headDropStartTime) {
        this.headDropStartTime = now
      }
      headDropDurationMs = now - this.headDropStartTime
    } else {
      this.headDropStartTime = null
      headDropDurationMs = 0
    }

    // Calculate head pose fatigue contribution score (0 - 100)
    // Rule: Head pose alone does NOT sound microsleep alarm, but contributes moderately (up to 85)
    let headPoseScore = 0
    if (isHeadDropping) {
      // Angle severity factor (how far below threshold)
      const severity = Math.min(1.0, (config.headDropPitchThreshold - this.smoothedPitch) / 20)
      
      // Duration factor
      if (headDropDurationMs >= config.headDropMinDurationMs) {
        // Sustained head drop: significant indicator of nodding off
        headPoseScore = Math.min(85, Math.round(40 + severity * 45))
      } else {
        // Brief head drop: slight indicator
        headPoseScore = Math.round(severity * 30)
      }
    }

    return {
      pitch: Math.round(this.smoothedPitch * 10) / 10,
      yaw: Math.round(this.smoothedYaw * 10) / 10,
      roll: Math.round(this.smoothedRoll * 10) / 10,
      isHeadDropping,
      headDropDurationMs,
      headPoseScore
    }
  }
}
