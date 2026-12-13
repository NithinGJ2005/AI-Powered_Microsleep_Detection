'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import Header from '@/components/header'
import LeftPanel from '@/components/left-panel'
import CenterPanel from '@/components/center-panel'
import RightPanel from '@/components/right-panel'
import { Toast } from '@/components/toast'
import { SettingsModal } from '@/components/settings-modal'
import { useDrowsinessDetection } from '@/hooks/useDrowsinessDetection'
import { playTestSound, playMildDrowsyAlert, playDrowsyAlert, startMicrosleepAlarm, stopMicrosleepAlarm } from '@/lib/audio'
import { DrowsinessMetrics } from '@/lib/types'

export default function Dashboard() {
  const [isDetecting, setIsDetecting] = useState(false)
  const [status, setStatus] = useState('awake')
  const [earValue, setEarValue] = useState(0.35)
  const [earHistory, setEarHistory] = useState<number[]>(Array(60).fill(0.35))
  const [scoreHistory, setScoreHistory] = useState<number[]>(Array(60).fill(0))
  const [alerts, setAlerts] = useState<Array<{ id: string; message: string; time: string }>>([
    { id: '1', message: 'System initialized - OpenCV.js + MediaPipe 478 ready', time: '00:00:00' }
  ])

  // Configurable thresholds
  const [threshold, setThreshold] = useState(0.24)
  const [sensitivity, setSensitivity] = useState(0.7)
  const [alertVolume, setAlertVolume] = useState(0.8)
  const [headDropThreshold, setHeadDropThreshold] = useState(-16)
  const [marThreshold, setMarThreshold] = useState(0.58)
  const [openCvEnabled, setOpenCvEnabled] = useState(true)

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' } | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const statusRef = useRef(status)
  statusRef.current = status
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

  // Handle incoming real-time multimodal metrics from Computer Vision pipeline
  const handleMetricsUpdate = useCallback((m: DrowsinessMetrics) => {
    // 1. Mesh loss handling: if face lost or mesh calibrating
    if (!m.isMeshLocked) {
      if (statusRef.current === 'microsleep' || statusRef.current === 'drowsy' || statusRef.current === 'high-drowsiness') {
        stopMicrosleepAlarm()
      }
      const newStatus = m.isFaceDetected ? 'searching' : 'no-face'
      if (statusRef.current !== newStatus) {
        setStatus(newStatus)
      }
      return
    }

    // 2. Mesh locked: update live metrics and trend series
    setEarValue(m.ear.ear)
    setEarHistory(prev => [...prev.slice(1), m.ear.ear])
    setScoreHistory(prev => [...prev.slice(1), m.drowsinessScore])

    // 3. Audio & State Dispatch
    const nextState = m.state

    if (nextState !== statusRef.current) {
      setStatus(nextState)

      if (nextState === 'microsleep') {
        showToast('⚠️ Microsleep Detected! Eyes closed > 1s', 'error')
        addAlert('🚨 Microsleep detected! Immediate emergency alarm sounded.')
        startMicrosleepAlarm(alertVolumeRef.current)
      } else if (nextState === 'high-drowsiness') {
        stopMicrosleepAlarm()
        showToast('High Drowsiness Warning: Multi-Signal Fatigue', 'warning')
        addAlert('High drowsiness: prolonged closure + head dropping')
        playDrowsyAlert(alertVolumeRef.current)
      } else if (nextState === 'drowsy') {
        stopMicrosleepAlarm()
        showToast('Drowsiness Warning: Early fatigue detected', 'warning')
        addAlert('Drowsiness warning: slow blinks or yawning')
        playMildDrowsyAlert(alertVolumeRef.current)
      } else if (nextState === 'awake') {
        stopMicrosleepAlarm()
      }
    } else {
      // While in persistent state, handle continuous audio
      if (nextState === 'microsleep') {
        startMicrosleepAlarm(alertVolumeRef.current)
      } else if (nextState === 'high-drowsiness') {
        playDrowsyAlert(alertVolumeRef.current)
      } else if (nextState === 'drowsy') {
        playMildDrowsyAlert(alertVolumeRef.current)
      } else {
        stopMicrosleepAlarm()
      }
    }
  }, [showToast, addAlert])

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
    config: {
      earThreshold: threshold,
      headDropPitchThreshold: headDropThreshold,
      marThreshold: marThreshold
    },
    openCvConfig: {
      enabled: openCvEnabled
    },
    onMetricsUpdate: handleMetricsUpdate
  })

  // Start / Stop Handler
  const handleStartStop = async () => {
    if (isDetecting) {
      stopDetection()
      stopMicrosleepAlarm()
      setIsDetecting(false)
      setStatus('awake')
      showToast('Camera stopped and monitoring deactivated', 'success')
      addAlert('Detection paused')
    } else {
      setIsDetecting(true)
      setStatus('searching')
      showToast('Starting OpenCV.js & MediaPipe AI...', 'success')
      await startDetection()
      addAlert('Live webcam monitoring started')
    }
  }

  // Test Alert Button Handler
  const handleTestAlert = () => {
    playTestSound(alertVolume)
    showToast('🔔 Audio & Visual Alert Test (Multi-Tier)', 'warning')
    addAlert('Manual alert sound test triggered')
  }

  // Initialize client time
  useEffect(() => {
    setAlerts([
      { id: '1', message: 'System initialized - OpenCV.js + MediaPipe 478 ready', time: new Date().toLocaleTimeString() }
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
          {/* Left Panel - Live Webcam Feed, OpenCV CLAHE Toggle & Status */}
          <div className="lg:col-span-3">
            <LeftPanel 
              status={status}
              alerts={alerts}
              videoRef={videoRef}
              canvasRef={canvasRef}
              preprocessedCanvasRef={preprocessedCanvasRef}
              cameraActive={cameraActive}
              isModelLoading={isModelLoading}
              cameraError={cameraError}
              isFaceDetected={metrics.isFaceDetected}
              isMeshLocked={metrics.isMeshLocked}
              metrics={metrics}
            />
          </div>

          {/* Center Panel - Drowsiness Score Gauge, Dual Trend Chart & CV Signals */}
          <div className="lg:col-span-6">
            <CenterPanel
              earValue={earValue}
              earHistory={earHistory}
              threshold={threshold}
              isDetecting={isDetecting && cameraActive}
              isMeshLocked={metrics.isMeshLocked}
              isModelLoading={isModelLoading}
              metrics={metrics}
              scoreHistory={scoreHistory}
            />
          </div>

          {/* Right Panel - Sensitivity, Volume & Advanced CV Tuning */}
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
              headDropThreshold={headDropThreshold}
              onHeadDropThresholdChange={setHeadDropThreshold}
              marThreshold={marThreshold}
              onMarThresholdChange={setMarThreshold}
              openCvEnabled={openCvEnabled}
              onOpenCvToggle={setOpenCvEnabled}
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
