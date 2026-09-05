'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { DrowsinessMetrics, DrowsinessConfig, OpenCvConfig, Point3D } from '@/lib/types'
import { DEFAULT_DROWSINESS_CONFIG, DEFAULT_OPENCV_CONFIG } from '@/lib/drowsinessConfig'
import { loadOpenCv, getOpenCvPipeline, isOpenCvAvailable } from '@/lib/opencv'
import { calculateAverageEAR, TemporalEarTracker, LEFT_EYE_INDICES, RIGHT_EYE_INDICES } from '@/lib/ear'
import { HeadPoseTracker, HEAD_POSE_LANDMARKS } from '@/lib/headPose'
import { calculateMAR, YawnTracker, MOUTH_LANDMARKS } from '@/lib/yawning'
import { computeCombinedDrowsinessScore } from '@/lib/drowsinessScore'

interface UseDrowsinessDetectionProps {
  config?: Partial<DrowsinessConfig>
  openCvConfig?: Partial<OpenCvConfig>
  onMetricsUpdate?: (metrics: DrowsinessMetrics) => void
  onAlertTriggered?: (level: 0 | 1 | 2 | 3, message: string) => void
}

export function useDrowsinessDetection({
  config: userConfig,
  openCvConfig: userOpenCvConfig,
  onMetricsUpdate,
  onAlertTriggered
}: UseDrowsinessDetectionProps = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const preprocessedCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const [isModelLoading, setIsModelLoading] = useState(false)
  const [isOpenCvLoading, setIsOpenCvLoading] = useState(true)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  
  // Current active metrics
  const [metrics, setMetrics] = useState<DrowsinessMetrics>({
    drowsinessScore: 0,
    ear: { ear: 0.35, isClosed: false, closureDurationMs: 0, blinkCount: 0, prolongedClosureCount: 0, earScore: 0 },
    headPose: { pitch: 0, yaw: 0, roll: 0, isHeadDropping: false, headDropDurationMs: 0, headPoseScore: 0 },
    yawn: { mar: 0.25, isYawning: false, yawnDurationMs: 0, yawnCount: 0, yawnScore: 0 },
    isMeshLocked: false,
    isFaceDetected: false,
    state: 'awake',
    fps: 0,
    lightingCondition: 'normal',
    openCvActive: false
  })

  // Trackers and state refs
  const landmarkerRef = useRef<any>(null)
  const animFrameIdRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const earTrackerRef = useRef(new TemporalEarTracker())
  const headPoseTrackerRef = useRef(new HeadPoseTracker())
  const yawnTrackerRef = useRef(new YawnTracker())

  const consecutiveValidFramesRef = useRef<number>(0)
  const lastVideoTimeRef = useRef<number>(-1)
  const lastAlertLevelRef = useRef<number>(0)
  
  // FPS calculation refs
  const frameCountRef = useRef(0)
  const lastFpsCalcTimeRef = useRef(performance.now())
  const currentFpsRef = useRef(0)

  // Config refs to prevent recreation of detection loop
  const configRef = useRef<DrowsinessConfig>({ ...DEFAULT_DROWSINESS_CONFIG, ...userConfig })
  configRef.current = { ...DEFAULT_DROWSINESS_CONFIG, ...userConfig }

  const openCvConfigRef = useRef<OpenCvConfig>({ ...DEFAULT_OPENCV_CONFIG, ...userOpenCvConfig })
  openCvConfigRef.current = { ...DEFAULT_OPENCV_CONFIG, ...userOpenCvConfig }

  const onMetricsUpdateRef = useRef(onMetricsUpdate)
  onMetricsUpdateRef.current = onMetricsUpdate

  const onAlertTriggeredRef = useRef(onAlertTriggered)
  onAlertTriggeredRef.current = onAlertTriggered

  // Pre-warm MediaPipe FaceLandmarker and OpenCV in background so camera starts instantaneously
  useEffect(() => {
    let isMounted = true
    loadOpenCv().then(() => {
      if (isMounted) setIsOpenCvLoading(false)
    })

    const prewarmMediaPipe = async () => {
      try {
        if (!landmarkerRef.current) {
          const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
          const filesetResolver = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
          )
          let landmarker: any = null
          try {
            landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
              baseOptions: {
                modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                delegate: 'GPU'
              },
              runningMode: 'VIDEO',
              numFaces: 1
            })
          } catch (_gpuErr) {
            landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
              baseOptions: {
                modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
                delegate: 'CPU'
              },
              runningMode: 'VIDEO',
              numFaces: 1
            })
          }
          if (isMounted) {
            landmarkerRef.current = landmarker
          }
        }
      } catch (_err) {
        // Will be initialized when user clicks Start Detection
      }
    }

    prewarmMediaPipe()
    return () => { isMounted = false }
  }, [])

  // Canvas drawing routine for landmarks, contours, and 3D head orientation
  const drawOverlay = useCallback((
    canvas: HTMLCanvasElement,
    landmarks: Point3D[],
    currentMetrics: DrowsinessMetrics,
    width: number,
    height: number
  ) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, width, height)

    // Dynamic color coding based on drowsiness state
    let strokeColor = 'rgba(74, 222, 128, 0.9)' // green for awake
    let fillColor = 'rgba(74, 222, 128, 0.3)'
    if (!currentMetrics.isMeshLocked) {
      strokeColor = 'rgba(250, 204, 21, 0.8)' // yellow while calibrating
      fillColor = 'rgba(250, 204, 21, 0.15)'
    } else if (currentMetrics.state === 'microsleep') {
      strokeColor = 'rgba(239, 68, 68, 0.95)' // red for microsleep
      fillColor = 'rgba(239, 68, 68, 0.45)'
    } else if (currentMetrics.state === 'high-drowsiness') {
      strokeColor = 'rgba(249, 115, 22, 0.95)' // orange
      fillColor = 'rgba(249, 115, 22, 0.35)'
    } else if (currentMetrics.state === 'drowsy') {
      strokeColor = 'rgba(234, 179, 8, 0.95)' // yellow
      fillColor = 'rgba(234, 179, 8, 0.3)'
    }

    // 1. Draw Eye Contours
    const drawEyeContour = (indices: number[]) => {
      ctx.beginPath()
      indices.forEach((idx, i) => {
        const pt = landmarks[idx]
        if (!pt) return
        const x = pt.x * width
        const y = pt.y * height
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.strokeStyle = strokeColor
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = fillColor
      ctx.fill()

      // Vertex dots
      indices.forEach(idx => {
        const pt = landmarks[idx]
        if (!pt) return
        ctx.beginPath()
        ctx.arc(pt.x * width, pt.y * height, 2, 0, 2 * Math.PI)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
      })
    }

    drawEyeContour(LEFT_EYE_INDICES)
    drawEyeContour(RIGHT_EYE_INDICES)

    // 2. Draw Mouth Contour (inner & outer lip)
    const mouthIndices = [
      MOUTH_LANDMARKS.LEFT_CORNER,
      MOUTH_LANDMARKS.UPPER_LIP_LEFT,
      MOUTH_LANDMARKS.UPPER_LIP_CENTER,
      MOUTH_LANDMARKS.UPPER_LIP_RIGHT,
      MOUTH_LANDMARKS.RIGHT_CORNER,
      MOUTH_LANDMARKS.LOWER_LIP_RIGHT,
      MOUTH_LANDMARKS.LOWER_LIP_CENTER,
      MOUTH_LANDMARKS.LOWER_LIP_LEFT
    ]
    ctx.beginPath()
    mouthIndices.forEach((idx, i) => {
      const pt = landmarks[idx]
      if (!pt) return
      const x = pt.x * width
      const y = pt.y * height
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.strokeStyle = currentMetrics.yawn.isYawning ? 'rgba(239, 68, 68, 0.9)' : 'rgba(56, 189, 248, 0.7)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // 3. Draw 3D Head Orientation Projection
    const nose = landmarks[HEAD_POSE_LANDMARKS.NOSE_TIP]
    if (nose) {
      const noseX = nose.x * width
      const noseY = nose.y * height
      const pitchRad = (currentMetrics.headPose.pitch * Math.PI) / 180
      const yawRad = (currentMetrics.headPose.yaw * Math.PI) / 180

      const len = 40
      const targetX = noseX + len * Math.sin(yawRad)
      const targetY = noseY - len * Math.sin(pitchRad)

      ctx.beginPath()
      ctx.moveTo(noseX, noseY)
      ctx.lineTo(targetX, targetY)
      ctx.strokeStyle = currentMetrics.headPose.isHeadDropping ? 'rgba(239, 68, 68, 0.9)' : 'rgba(168, 85, 247, 0.8)'
      ctx.lineWidth = 2.5
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(targetX, targetY, 3, 0, 2 * Math.PI)
      ctx.fillStyle = currentMetrics.headPose.isHeadDropping ? '#ef4444' : '#a855f7'
      ctx.fill()
    }

    // 4. Live Status HUD Text
    ctx.font = 'bold 11px sans-serif'
    ctx.fillStyle = strokeColor
    if (currentMetrics.isMeshLocked) {
      ctx.fillText(`EAR: ${currentMetrics.ear.ear.toFixed(3)}  |  MAR: ${currentMetrics.yawn.mar.toFixed(2)}  |  PITCH: ${currentMetrics.headPose.pitch}°`, 12, 22)
    } else {
      ctx.fillText(`DETECTING & LOCKING FACIAL MESH...`, 12, 22)
    }
  }, [])

  const startDetection = useCallback(async () => {
    setCameraError(null)
    setIsModelLoading(true)
    consecutiveValidFramesRef.current = 0

    try {
      // 1. Request Webcam Stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      })
      streamRef.current = stream

      if (!videoRef.current) {
        throw new Error('Video preview element not ready')
      }

      videoRef.current.srcObject = stream
      // Make camera active immediately once stream is assigned
      setCameraActive(true)

      await new Promise<void>((resolve) => {
        if (!videoRef.current) return resolve()
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().then(resolve).catch(resolve)
        }
        // Fallback resolve if metadata takes > 500ms
        setTimeout(resolve, 500)
      })

      setIsModelLoading(false)

      // 2. Initialize MediaPipe FaceLandmarker if not already pre-warmed
      if (!landmarkerRef.current) {
        const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
        const filesetResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        )
        let landmarker: any = null
        try {
          landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
              delegate: 'GPU'
            },
            runningMode: 'VIDEO',
            numFaces: 1
          })
        } catch (_gpuErr) {
          landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
              delegate: 'CPU'
            },
            runningMode: 'VIDEO',
            numFaces: 1
          })
        }
        landmarkerRef.current = landmarker
      }

      // Offscreen canvas for OpenCV preprocessing
      if (!preprocessedCanvasRef.current) {
        preprocessedCanvasRef.current = document.createElement('canvas')
      }

      // Temporary offscreen canvas to capture raw video frames into ImageData for OpenCV
      const rawFrameCanvas = document.createElement('canvas')

      // 3. Real-Time Detection Loop
      const processFrame = () => {
        const video = videoRef.current
        const landmarker = landmarkerRef.current
        const overlayCanvas = canvasRef.current
        const preprocessedCanvas = preprocessedCanvasRef.current

        if (video && landmarker && video.readyState >= 2) {
          if (video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime
            const now = Date.now()
            const perfNow = performance.now()

            // Calculate FPS
            frameCountRef.current += 1
            if (perfNow - lastFpsCalcTimeRef.current >= 1000) {
              currentFpsRef.current = Math.round((frameCountRef.current * 1000) / (perfNow - lastFpsCalcTimeRef.current))
              frameCountRef.current = 0
              lastFpsCalcTimeRef.current = perfNow
            }

            const width = video.videoWidth || 640
            const height = video.videoHeight || 480

            if (rawFrameCanvas.width !== width || rawFrameCanvas.height !== height) {
              rawFrameCanvas.width = width
              rawFrameCanvas.height = height
            }

            // Draw video to raw frame canvas
            const rawCtx = rawFrameCanvas.getContext('2d', { willReadFrequently: true })
            if (rawCtx) {
              rawCtx.drawImage(video, 0, 0, width, height)
            }

            // Step A: Run OpenCV Preprocessing Pipeline (CLAHE, Denoising, Dynamic Illumination)
            const openCvPipeline = getOpenCvPipeline()
            const { lightingCondition, appliedOpenCv } = openCvPipeline.process(
              rawFrameCanvas,
              preprocessedCanvas!,
              openCvConfigRef.current
            )

            // Step B: Pass preprocessed frame canvas to MediaPipe Face Landmarker
            // This satisfies the architecture requirement: Camera -> OpenCV -> MediaPipe!
            try {
              const inputTarget = appliedOpenCv && preprocessedCanvas ? preprocessedCanvas : video
              const results = landmarker.detectForVideo(inputTarget, perfNow)

              if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                const landmarks: Point3D[] = results.faceLandmarks[0]

                // Step C: Extract Computer Vision Signals
                const { ear } = calculateAverageEAR(landmarks, width, height)
                const mar = calculateMAR(landmarks, width, height)

                // Verify plausible face geometry
                const isValidGeometry = !isNaN(ear) && ear > 0.04 && ear < 0.65 && !isNaN(mar)
                if (isValidGeometry) {
                  consecutiveValidFramesRef.current += 1
                } else {
                  consecutiveValidFramesRef.current = 0
                }

                // Mesh is locked after 3 consecutive valid frames
                const isMeshLocked = consecutiveValidFramesRef.current >= 3

                // Step D: Run Temporal Analyzers
                const earData = earTrackerRef.current.update(ear, isMeshLocked, configRef.current, now)
                const headPoseData = headPoseTrackerRef.current.update(landmarks, isMeshLocked, configRef.current, now)
                const yawnData = yawnTrackerRef.current.update(mar, isMeshLocked, configRef.current, now)

                // Step E: Compute Weighted Multi-Signal Drowsiness Score (0 - 100)
                const fusion = computeCombinedDrowsinessScore(
                  earData,
                  headPoseData,
                  yawnData,
                  isMeshLocked,
                  true,
                  configRef.current
                )

                const currentMetrics: DrowsinessMetrics = {
                  drowsinessScore: fusion.drowsinessScore,
                  ear: earData,
                  headPose: headPoseData,
                  yawn: yawnData,
                  isMeshLocked,
                  isFaceDetected: true,
                  state: fusion.state,
                  fps: currentFpsRef.current,
                  lightingCondition,
                  openCvActive: appliedOpenCv
                }

                setMetrics(currentMetrics)
                if (onMetricsUpdateRef.current) {
                  onMetricsUpdateRef.current(currentMetrics)
                }

                // Alert dispatch
                if (fusion.alertLevel !== lastAlertLevelRef.current) {
                  lastAlertLevelRef.current = fusion.alertLevel
                  if (onAlertTriggeredRef.current && fusion.alertLevel > 0) {
                    let alertMsg = ''
                    if (fusion.alertLevel === 3) alertMsg = '🚨 Microsleep detected! Continuous eye closure.'
                    else if (fusion.alertLevel === 2) alertMsg = '⚠️ High drowsiness alert: combined fatigue signals.'
                    else if (fusion.alertLevel === 1) alertMsg = 'Drowsiness warning: prolonged closure / nodding.'
                    onAlertTriggeredRef.current(fusion.alertLevel, alertMsg)
                  }
                }

                // Step F: Draw visual overlay
                if (overlayCanvas) {
                  drawOverlay(overlayCanvas, landmarks, currentMetrics, width, height)
                }
              } else {
                // No face detected in frame
                consecutiveValidFramesRef.current = 0
                earTrackerRef.current.reset()
                headPoseTrackerRef.current.reset()
                yawnTrackerRef.current.reset()

                const fallbackMetrics: DrowsinessMetrics = {
                  drowsinessScore: 0,
                  ear: { ear: 0.35, isClosed: false, closureDurationMs: 0, blinkCount: 0, prolongedClosureCount: 0, earScore: 0 },
                  headPose: { pitch: 0, yaw: 0, roll: 0, isHeadDropping: false, headDropDurationMs: 0, headPoseScore: 0 },
                  yawn: { mar: 0.25, isYawning: false, yawnDurationMs: 0, yawnCount: 0, yawnScore: 0 },
                  isMeshLocked: false,
                  isFaceDetected: false,
                  state: 'no-face',
                  fps: currentFpsRef.current,
                  lightingCondition,
                  openCvActive: appliedOpenCv
                }

                setMetrics(fallbackMetrics)
                if (onMetricsUpdateRef.current) {
                  onMetricsUpdateRef.current(fallbackMetrics)
                }

                if (overlayCanvas) {
                  const ctx = overlayCanvas.getContext('2d')
                  if (ctx) ctx.clearRect(0, 0, width, height)
                }
              }
            } catch (_frameErr) {
              // Frame dropped or skipped
            }
          }
        }

        animFrameIdRef.current = requestAnimationFrame(processFrame)
      }

      animFrameIdRef.current = requestAnimationFrame(processFrame)
    } catch (err: any) {
      console.error('Camera or Detection loop error:', err)
      setIsModelLoading(false)
      setCameraActive(false)
      setCameraError(err.message || 'Camera access failed. Please verify browser permissions.')
    }
  }, [drawOverlay])

  const stopDetection = useCallback(() => {
    consecutiveValidFramesRef.current = 0
    earTrackerRef.current.reset()
    headPoseTrackerRef.current.reset()
    yawnTrackerRef.current.reset()

    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current)
      animFrameIdRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
      }
    }

    setCameraActive(false)
    setIsModelLoading(false)
    setMetrics(prev => ({
      ...prev,
      isFaceDetected: false,
      isMeshLocked: false,
      state: 'awake',
      drowsinessScore: 0
    }))
  }, [])

  useEffect(() => {
    return () => {
      stopDetection()
    }
  }, [stopDetection])

  return {
    videoRef,
    canvasRef,
    preprocessedCanvasRef,
    metrics,
    isModelLoading,
    isOpenCvLoading,
    cameraActive,
    cameraError,
    startDetection,
    stopDetection
  }
}
