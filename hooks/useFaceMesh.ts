'use client'

import { useDrowsinessDetection } from './useDrowsinessDetection'
import { DrowsinessMetrics } from '@/lib/types'

interface UseFaceMeshProps {
  onEarUpdate?: (ear: number, isMeshLocked: boolean) => void
  onMetricsUpdate?: (metrics: DrowsinessMetrics) => void
  status?: string
}

export function useFaceMesh({ onEarUpdate, onMetricsUpdate }: UseFaceMeshProps = {}) {
  const {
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
  } = useDrowsinessDetection({
    onMetricsUpdate: (m) => {
      if (onEarUpdate) {
        onEarUpdate(m.ear.ear, m.isMeshLocked)
      }
      if (onMetricsUpdate) {
        onMetricsUpdate(m)
      }
    }
  })

  return {
    videoRef,
    canvasRef,
    preprocessedCanvasRef,
    metrics,
    isModelLoading,
    isOpenCvLoading,
    cameraActive,
    cameraError,
    currentEar: metrics.ear.ear,
    isFaceDetected: metrics.isFaceDetected,
    isMeshLocked: metrics.isMeshLocked,
    startDetection,
    stopDetection
  }
}
