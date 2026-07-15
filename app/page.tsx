'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/header'
import LeftPanel from '@/components/left-panel'
import CenterPanel from '@/components/center-panel'
import RightPanel from '@/components/right-panel'
import { Toast } from '@/components/toast'
import { SettingsModal } from '@/components/settings-modal'

export default function Dashboard() {
  const [isDetecting, setIsDetecting] = useState(false)
  const [status, setStatus] = useState('awake')
  const [earValue, setEarValue] = useState(0.42)
  const [earHistory, setEarHistory] = useState<number[]>(Array(60).fill(0.42))
  const [alerts, setAlerts] = useState<Array<{ id: string; message: string; time: string }>>([
    { id: '1', message: 'System initialized', time: '00:00:00' }
  ])
  const [threshold, setThreshold] = useState(0.25)
  const [sensitivity, setSensitivity] = useState(0.7)
  const [alertVolume, setAlertVolume] = useState(0.8)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' } | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  // Simulate real-time EAR updates
  useEffect(() => {
    if (!isDetecting) return

    const interval = setInterval(() => {
      // Realistic EAR fluctuation
      const randomChange = (Math.random() - 0.5) * 0.08
      let newEar = Math.max(0.15, Math.min(0.55, earValue + randomChange))
      
      // Occasional dips to simulate drowsiness
      if (Math.random() < 0.15) {
        newEar *= (0.6 + Math.random() * 0.3)
      }

      setEarValue(newEar)
      setEarHistory(prev => [...prev.slice(1), newEar])

      // Determine status and trigger alerts
      if (newEar < threshold) {
        if (status !== 'microsleep') {
          setStatus('microsleep')
          showToast('⚠️ Microsleep Detected!', 'error')
          addAlert('Microsleep detected - intervention recommended')
        }
      } else if (newEar < threshold + 0.1) {
        if (status !== 'drowsy') {
          setStatus('drowsy')
          showToast('Drowsiness detected', 'warning')
          addAlert('Drowsiness detected - increased monitoring')
        }
      } else {
        setStatus('awake')
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [isDetecting, earValue, threshold, status])

  const showToast = (message: string, type: 'success' | 'warning' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const addAlert = (message: string) => {
    const now = new Date().toLocaleTimeString()
    setAlerts(prev => [{ id: Date.now().toString(), message, time: now }, ...prev].slice(0, 10))
  }

  const handleStartStop = () => {
    setIsDetecting(!isDetecting)
    showToast(
      isDetecting ? 'Detection stopped' : 'Detection started',
      'success'
    )
  }

  const handleTestAlert = () => {
    showToast('🔔 Test Alert!', 'warning')
    addAlert('Test alert triggered')
  }

  return (
    <div className="min-h-screen bg-background">
      <Header onSettingsClick={() => setShowSettings(true)} />
      
      <main className="p-4 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
          {/* Left Panel */}
          <div className="lg:col-span-3">
            <LeftPanel 
              status={status}
              alerts={alerts}
            />
          </div>

          {/* Center Panel */}
          <div className="lg:col-span-6">
            <CenterPanel
              earValue={earValue}
              earHistory={earHistory}
              threshold={threshold}
              isDetecting={isDetecting}
            />
          </div>

          {/* Right Panel */}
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
