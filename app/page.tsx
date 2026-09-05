'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import Header from '@/components/header'
import LeftPanel from '@/components/left-panel'
import CenterPanel from '@/components/center-panel'
import RightPanel from '@/components/right-panel'
import { Toast } from '@/components/toast'
import { SettingsModal } from '@/components/settings-modal'
import { useFaceMesh } from '@/hooks/useFaceMesh'
import { playTestSound, playDrowsyAlert, startMicrosleepAlarm, stopMicrosleepAlarm } from '@/lib/audio'

export default function Dashboard() {
  const [isDetecting, setIsDetecting] = useState(false)
  const [status, setStatus] = useState('awake')
  const [earValue, setEarValue] = useState(0.35)
  const [earHistory, setEarHistory] = useState<number[]>(Array(60).fill(0.35))
  const [alerts, setAlerts] = useState<Array<{ id: string; message: string; time: string }>>([
    { id: '1', message: 'System initialized - Real AI ready', time: '00:00:00' }
  ])
  const [threshold, setThreshold] = useState(0.24)
  const [sensitivity, setSensitivity] = useState(0.7)
  const [alertVolume, setAlertVolume] = useState(0.8)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' } | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  // Track consecutive closed frames (immune to computer/processing lag!)
  const consecutiveClosedFramesRef = useRef<number>(0)
  const lastDrowsySoundRef = useRef<number>(0)
  const statusRef = useRef(status)
  statusRef.current = status
  const thresholdRef = useRef(threshold)
  thresholdRef.current = threshold
  const alertVolumeRef = useRef(alertVolume)
  alertVolumeRef.current = alertVolume

  const showToast = useCallback((message: string, type: 'success' | 'warning' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }, [])

  const addAlert = useCallback((message: string) => {
    const now = new Date().toLocaleTimeString()
    setAlerts(prev => [{ id: Date.now().toString(), message, time: now }, ...prev].slice(0, 15))
  }, [])

  // Process live EAR updates from computer vision
  // ONLY measures when eye mesh is verified and locked around the eyes
  const handleEarUpdate = useCallback((newEar: number, isLocked: boolean) => {
    // 1. If eye mesh is not yet locked, do NOT plot to graph and do NOT count as microsleep
    if (!isLocked) {
      consecutiveClosedFramesRef.current = 0
      if (statusRef.current === 'microsleep' || statusRef.current === 'drowsy') {
        stopMicrosleepAlarm()
      }
      if (statusRef.current !== 'searching') {
        setStatus('searching')
      }
      return
    }

    // 2. Eye mesh is confirmed locked on the eyes!
    // Now and ONLY now: update live value and add to trend graph
    setEarValue(newEar)
    setEarHistory(prev => [...prev.slice(1), newEar])

    const currentThreshold = thresholdRef.current

    if (newEar < currentThreshold) {
      consecutiveClosedFramesRef.current += 1

      // Immune to processing delays: requires actual consecutive video frames of closed eyes
      // ~22-25 frames at 25-30 FPS = ~1 second continuous closure
      if (consecutiveClosedFramesRef.current >= 22) {
        if (statusRef.current !== 'microsleep') {
          setStatus('microsleep')
          showToast('⚠️ Microsleep Detected! Eyes closed > 1s', 'error')
          addAlert('🚨 Microsleep detected! Immediate alert sounded.')
          startMicrosleepAlarm(alertVolumeRef.current)
        }
      } 
      // ~8-12 frames = ~400ms closure -> Drowsiness warning
      else if (consecutiveClosedFramesRef.current >= 8) {
        if (statusRef.current !== 'drowsy' && statusRef.current !== 'microsleep') {
          setStatus('drowsy')
          showToast('Drowsiness Warning - Prolonged eye closure', 'warning')
          addAlert('Drowsiness warning: eyes droopy')
          const now = Date.now()
          if (now - lastDrowsySoundRef.current > 3000) {
            playDrowsyAlert(alertVolumeRef.current)
            lastDrowsySoundRef.current = now
          }
        }
      }
    } else {
      // Eyes are open and confirmed tracked
      consecutiveClosedFramesRef.current = 0

      if (statusRef.current === 'microsleep' || statusRef.current === 'drowsy' || statusRef.current === 'searching' || statusRef.current === 'no-face') {
        stopMicrosleepAlarm()
        setStatus('awake')
      }
    }
  }, [showToast, addAlert])

  const {
    videoRef,
    canvasRef,
    isModelLoading,
    cameraActive,
    cameraError,
    isFaceDetected,
    isMeshLocked,
    startDetection,
    stopDetection
  } = useFaceMesh({
    onEarUpdate: handleEarUpdate,
    status
  })

  // Start / Stop handler
  const handleStartStop = async () => {
    if (isDetecting) {
      stopDetection()
      stopMicrosleepAlarm()
      consecutiveClosedFramesRef.current = 0
      setIsDetecting(false)
      setStatus('awake')
      showToast('Camera stopped and monitoring deactivated', 'success')
      addAlert('Detection paused')
    } else {
      setIsDetecting(true)
      setStatus('searching')
      showToast('Starting camera & loading MediaPipe AI...', 'success')
      await startDetection()
      addAlert('Live webcam monitoring started')
    }
  }

  // Test alert button handler
  const handleTestAlert = () => {
    playTestSound(alertVolume)
    showToast('🔔 Audio & Visual Alert Test', 'warning')
    addAlert('Manual alert sound test triggered')
  }

  // Set actual client local time after hydration and cleanup on unmount
  useEffect(() => {
    setAlerts([
      { id: '1', message: 'System initialized - Real AI ready', time: new Date().toLocaleTimeString() }
    ])
    return () => {
      stopMicrosleepAlarm()
    }
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <Header onSettingsClick={() => setShowSettings(true)} />
      
      <main className="p-4 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
          {/* Left Panel - Live Webcam Feed & Status */}
          <div className="lg:col-span-3">
            <LeftPanel 
              status={status}
              alerts={alerts}
              videoRef={videoRef}
              canvasRef={canvasRef}
              cameraActive={cameraActive}
              isModelLoading={isModelLoading}
              cameraError={cameraError}
              isFaceDetected={isFaceDetected}
              isMeshLocked={isMeshLocked}
            />
          </div>

          {/* Center Panel - Real-time EAR Metric & Trend Chart */}
          <div className="lg:col-span-6">
            <CenterPanel
              earValue={earValue}
              earHistory={earHistory}
              threshold={threshold}
              isDetecting={isDetecting && cameraActive}
              isMeshLocked={isMeshLocked}
              isModelLoading={isModelLoading}
            />
          </div>

          {/* Right Panel - Sensitivity, Volume & Controls */}
          <div className="lg:col-span-3">
            <RightPanel
              isDetecting={isDetecting}
              threshold={threshold}
              sensitivity={sensitivity}
              alertVolume={alertVolume}
              onThresholdChange={setThreshold}
              onSensitivityChange={setSensitivity}
              onAlertVolumeChange={setAlertVolume}
              onStartStop={handleStartStop}
              onTestAlert={handleTestAlert}
            />
          </div>
        </div>
      </main>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  )
}
