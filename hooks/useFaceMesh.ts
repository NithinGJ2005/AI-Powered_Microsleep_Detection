'use client'

import { useRef, useState, useCallback, useEffect } from 'react'

// Suppress benign WebAssembly / TensorFlow Lite info logs from triggering Next.js dev error overlay
if (typeof window !== 'undefined') {
  const origConsoleError = console.error
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('INFO:') ||
       args[0].includes('TensorFlow Lite') ||
       args[0].includes('XNNPACK delegate') ||
       args[0].includes('gl_context'))
    ) {
      console.info(...args)
      return
    }
    origConsoleError.apply(console, args)
  }
}

// Canonical eye landmark indices for MediaPipe Face Mesh
const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144]
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380]

interface Point {
  x: number
  y: number
  z?: number
}

function euclideanDistance(p1: Point, p2: Point, width: number, height: number): number {
  const dx = (p1.x - p2.x) * width
  const dy = (p1.y - p2.y) * height
  return Math.hypot(dx, dy)
}

function calculateEAR(landmarks: Point[], eyeIndices: number[], width: number, height: number): number {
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

interface UseFaceMeshProps {
  onEarUpdate?: (ear: number, isMeshLocked: boolean) => void
  status?: string
}

export function useFaceMesh({ onEarUpdate, status = 'awake' }: UseFaceMeshProps = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [isModelLoading, setIsModelLoading] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [currentEar, setCurrentEar] = useState(0.35)
  const [isFaceDetected, setIsFaceDetected] = useState(false)
  const [isMeshLocked, setIsMeshLocked] = useState(false)

  const landmarkerRef = useRef<any>(null)
  const animFrameIdRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const onEarUpdateRef = useRef(onEarUpdate)
  const statusRef = useRef(status)
  const lastVideoTimeRef = useRef<number>(-1)
  const consecutiveValidFramesRef = useRef<number>(0)

  useEffect(() => {
    onEarUpdateRef.current = onEarUpdate
  }, [onEarUpdate])

  useEffect(() => {
    statusRef.current = status
  }, [status])

  // Render visual tracking mesh on canvas
  const drawLandmarks = useCallback((
    landmarks: Point[],
    canvas: HTMLCanvasElement,
    width: number,
    height: number,
    ear: number,
    locked: boolean
  ) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, width, height)

    const currentStatus = statusRef.current
    let strokeColor = 'rgba(74, 222, 128, 0.9)' // green for awake
    let fillColor = 'rgba(74, 222, 128, 0.35)'
    if (!locked) {
      strokeColor = 'rgba(250, 204, 21, 0.8)' // yellow while locking
      fillColor = 'rgba(250, 204, 21, 0.2)'
    } else if (currentStatus === 'drowsy') {
      strokeColor = 'rgba(250, 204, 21, 0.95)' // yellow
      fillColor = 'rgba(250, 204, 21, 0.4)'
    } else if (currentStatus === 'microsleep') {
      strokeColor = 'rgba(248, 113, 113, 0.95)' // red
      fillColor = 'rgba(248, 113, 113, 0.5)'
    }

    const drawEye = (indices: number[]) => {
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

      indices.forEach(idx => {
        const pt = landmarks[idx]
        if (!pt) return
        ctx.beginPath()
        ctx.arc(pt.x * width, pt.y * height, 2, 0, 2 * Math.PI)
        ctx.fillStyle = '#ffffff'
        ctx.fill()
      })
    }

    drawEye(LEFT_EYE_INDICES)
    drawEye(RIGHT_EYE_INDICES)

    // Render live EAR readout directly on overlay once locked
    ctx.font = '12px sans-serif'
    ctx.fillStyle = strokeColor
    if (locked) {
      ctx.fillText(`EAR: ${ear.toFixed(3)} [MESH LOCKED]`, 14, 24)
    } else {
      ctx.fillText(`DETECTING EYES...`, 14, 24)
    }
  }, [])

  const startDetection = useCallback(async () => {
    setCameraError(null)
    setIsModelLoading(true)
    consecutiveValidFramesRef.current = 0
    setIsMeshLocked(false)

    try {
      // 1. Request user webcam stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      })
      streamRef.current = stream

      if (!videoRef.current) {
        throw new Error('Video preview element not available')
      }

      videoRef.current.srcObject = stream
      await new Promise<void>((resolve) => {
        if (!videoRef.current) return resolve()
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().then(resolve).catch(resolve)
        }
      })

      // 2. Initialize MediaPipe Tasks Vision FaceLandmarker
      if (!landmarkerRef.current) {
        const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
        const filesetResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        )
        const landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numFaces: 1
        })
        landmarkerRef.current = landmarker
      }

      setCameraActive(true)
      setIsModelLoading(false)

      // 3. Smooth animation frame loop
      const processFrame = () => {
        const video = videoRef.current
        const landmarker = landmarkerRef.current
        const canvas = canvasRef.current

        if (video && landmarker && video.readyState >= 2) {
          if (video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime
            const startTimeMs = performance.now()
            try {
              const results = landmarker.detectForVideo(video, startTimeMs)

              const width = canvas?.width || video.videoWidth || 640
              const height = canvas?.height || video.videoHeight || 480

              if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                const landmarks = results.faceLandmarks[0]
                const leftEar = calculateEAR(landmarks, LEFT_EYE_INDICES, width, height)
                const rightEar = calculateEAR(landmarks, RIGHT_EYE_INDICES, width, height)
                const avgEar = (leftEar + rightEar) / 2

                // Verify eye geometry is plausible (not garbage or uncalibrated frame)
                const isValidGeometry = !isNaN(avgEar) && avgEar > 0.04 && avgEar < 0.65

                if (isValidGeometry) {
                  consecutiveValidFramesRef.current += 1
                } else {
                  consecutiveValidFramesRef.current = 0
                }

                // Mesh is locked only after at least 3 consecutive stable frames
                const locked = consecutiveValidFramesRef.current >= 3
                setIsMeshLocked(locked)
                setIsFaceDetected(true)
                setCurrentEar(avgEar)

                if (canvas) {
                  drawLandmarks(landmarks, canvas, width, height, avgEar, locked)
                }

                // Notify parent: only considered real measurement if locked
                if (onEarUpdateRef.current) {
                  onEarUpdateRef.current(avgEar, locked)
                }
              } else {
                consecutiveValidFramesRef.current = 0
                setIsFaceDetected(false)
                setIsMeshLocked(false)
                if (canvas) {
                  const ctx = canvas.getContext('2d')
                  if (ctx) ctx.clearRect(0, 0, width, height)
                }
                if (onEarUpdateRef.current) {
                  onEarUpdateRef.current(0.35, false)
                }
              }
            } catch (_frameError) {
              // Frame dropped or skipped, continue next frame
            }
          }
        }

        animFrameIdRef.current = requestAnimationFrame(processFrame)
      }

      animFrameIdRef.current = requestAnimationFrame(processFrame)
    } catch (err: any) {
      console.error('Camera or FaceLandmarker error:', err)
      setIsModelLoading(false)
      setCameraActive(false)
      setCameraError(err.message || 'Camera access failed. Please verify browser permissions.')
    }
  }, [drawLandmarks])

  const stopDetection = useCallback(() => {
    consecutiveValidFramesRef.current = 0
    setIsMeshLocked(false)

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
    setIsFaceDetected(false)
  }, [])

  useEffect(() => {
    return () => {
      stopDetection()
    }
  }, [stopDetection])

  return {
    videoRef,
    canvasRef,
    isModelLoading,
    cameraActive,
    cameraError,
    currentEar,
    isFaceDetected,
    isMeshLocked,
    startDetection,
    stopDetection
  }
}
