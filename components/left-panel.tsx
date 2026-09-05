'use client'

import { useState } from 'react'
import { AlertCircle, Eye, AlertTriangle, CheckCircle2, Camera, Loader2, VideoOff, ScanFace, Layers } from 'lucide-react'
import { DrowsinessMetrics } from '@/lib/types'

interface LeftPanelProps {
  status: string
  alerts: Array<{ id: string; message: string; time: string }>
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  preprocessedCanvasRef?: React.RefObject<HTMLCanvasElement | null>
  cameraActive: boolean
  isModelLoading: boolean
  cameraError: string | null
  isFaceDetected: boolean
  isMeshLocked?: boolean
  metrics?: DrowsinessMetrics
}

export default function LeftPanel({
  status,
  alerts,
  videoRef,
  canvasRef,
  preprocessedCanvasRef,
  cameraActive,
  isModelLoading,
  cameraError,
  isFaceDetected,
  isMeshLocked = false,
  metrics
}: LeftPanelProps) {
  const [showOpenCvFeed, setShowOpenCvFeed] = useState(false)

  const getStatusColor = () => {
    switch (status) {
      case 'awake':
        return 'bg-green-500/10 border-green-500/40 text-green-400'
      case 'drowsy':
        return 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400'
      case 'high-drowsiness':
        return 'bg-orange-500/15 border-orange-500/50 text-orange-400'
      case 'microsleep':
        return 'bg-red-500/20 border-red-500/60 text-red-400 animate-pulse'
      case 'searching':
      case 'no-face':
        return 'bg-amber-500/10 border-amber-500/40 text-amber-400'
      default:
        return 'bg-muted border-border text-muted-foreground'
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'awake':
        return <CheckCircle2 size={24} className="text-green-400" />
      case 'drowsy':
        return <AlertTriangle size={24} className="text-yellow-400" />
      case 'high-drowsiness':
        return <AlertTriangle size={24} className="text-orange-400" />
      case 'microsleep':
        return <AlertCircle size={24} className="text-red-400" />
      case 'searching':
        return <ScanFace size={24} className="text-amber-400 animate-pulse" />
      case 'no-face':
        return <AlertTriangle size={24} className="text-amber-400" />
      default:
        return <Eye size={24} className="text-muted-foreground" />
    }
  }

  const getStatusText = () => {
    switch (status) {
      case 'awake':
        return 'Awake & Focused'
      case 'drowsy':
        return 'Mild Drowsiness (Level 1)'
      case 'high-drowsiness':
        return 'High Drowsiness Alert (Level 2)'
      case 'microsleep':
        return '🚨 Microsleep Alert (Level 3)'
      case 'searching':
        return 'Aligning 3D Facial Mesh'
      case 'no-face':
        return 'No Face Detected'
      default:
        return 'Ready'
    }
  }

  const getStatusSubtext = () => {
    switch (status) {
      case 'awake':
        return 'Eye, head pose, and mouth metrics normal. Driver attentive.'
      case 'drowsy':
        return 'Early fatigue signals detected (slow blinks or yawning).'
      case 'high-drowsiness':
        return 'Combined fatigue: prolonged closure + head dropping forward.'
      case 'microsleep':
        return 'Continuous eye closure > 1.0s confirmed! Audio alarm active.'
      case 'searching':
        return 'Locking 478 landmarks before computing fatigue score...'
      case 'no-face':
        return 'Please position your face directly in the camera view.'
      default:
        return 'Start detection to begin real-time multimodal monitoring.'
    }
  }

  return (
    <div className="space-y-4">
      {/* Live Webcam Preview Container */}
      <div className="card-shadow rounded-xl overflow-hidden bg-card border border-border">
        <div className="relative aspect-video bg-neutral-950 flex items-center justify-center overflow-hidden">
          {/* Real Video Element */}
          <video
            ref={videoRef}
            playsInline
            autoPlay
            muted
            className={`w-full h-full object-cover -scale-x-100 transition-opacity duration-300 ${
              cameraActive && !showOpenCvFeed ? 'opacity-100 block' : 'opacity-0 hidden'
            }`}
          />

          {/* OpenCV Preprocessed Canvas Preview (mirrored) */}
          {cameraActive && showOpenCvFeed && preprocessedCanvasRef?.current && (
            <canvas
              ref={(canvas) => {
                if (canvas && preprocessedCanvasRef.current) {
                  const ctx = canvas.getContext('2d')
                  if (ctx) {
                    canvas.width = preprocessedCanvasRef.current.width || 640
                    canvas.height = preprocessedCanvasRef.current.height || 480
                    ctx.drawImage(preprocessedCanvasRef.current, 0, 0)
                  }
                }
              }}
              className="w-full h-full object-cover -scale-x-100 block"
            />
          )}

          {/* AI Mesh Canvas Overlay (mirrored to match video) */}
          <canvas
            ref={canvasRef}
            width={640}
            height={480}
            className={`absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none ${
              cameraActive ? 'block' : 'hidden'
            }`}
          />

          {/* Camera Loading Overlay */}
          {!cameraActive && isModelLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/90 backdrop-blur-xs p-4 text-center z-10">
              <Loader2 size={36} className="animate-spin text-primary mb-3" />
              <p className="text-sm font-medium text-foreground">Starting Camera & Vision AI...</p>
              <p className="text-xs text-muted-foreground mt-1">Connecting camera stream</p>
            </div>
          )}

          {/* Camera Error Display */}
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/40 p-4 text-center z-10 border border-red-500/30">
              <VideoOff size={40} className="text-red-400 mb-2" />
              <p className="text-sm font-semibold text-red-200">Camera Access Error</p>
              <p className="text-xs text-red-300 mt-1 max-w-xs">{cameraError}</p>
            </div>
          )}

          {/* Offline / Idle State */}
          {!cameraActive && !isModelLoading && !cameraError && (
            <div className="text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 border border-primary/20">
                <Camera size={26} className="text-primary" />
              </div>
              <p className="text-sm font-medium text-foreground">Webcam Offline</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-[200px] mx-auto">
                Click <span className="font-semibold text-foreground">"Start Detection"</span> to launch computer vision feed
              </p>
            </div>
          )}

          {/* Live Indicator Badges */}
          {cameraActive && (
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-medium text-white border border-white/10 z-10">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>LIVE</span>
              {isMeshLocked ? (
                <span className="text-green-400 ml-1">● Locked</span>
              ) : isFaceDetected ? (
                <span className="text-yellow-400 ml-1">○ Locking...</span>
              ) : (
                <span className="text-amber-400 ml-1">○ No Face</span>
              )}
            </div>
          )}

          {/* OpenCV Feed Switcher Button */}
          {cameraActive && (
            <button
              onClick={() => setShowOpenCvFeed(!showOpenCvFeed)}
              className="absolute top-2 right-2 flex items-center gap-1 bg-black/75 hover:bg-black/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-medium text-white border border-white/10 z-10 transition-colors"
              title="Toggle between raw camera feed and OpenCV CLAHE contrast enhanced feed"
            >
              <Layers size={12} className={showOpenCvFeed ? 'text-emerald-400' : 'text-muted-foreground'} />
              <span>{showOpenCvFeed ? 'OpenCV View' : 'Raw View'}</span>
            </button>
          )}

          {/* Feature Micro-Badges at Bottom */}
          {cameraActive && isMeshLocked && (
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-white bg-black/60 backdrop-blur-sm px-2.5 py-0.5 rounded-lg border border-white/5 z-10">
              <span className={metrics?.headPose.isHeadDropping ? 'text-red-400 font-bold' : 'text-neutral-300'}>
                Head: {metrics?.headPose.isHeadDropping ? 'DROPPING' : 'OK'}
              </span>
              <span className={metrics?.yawn.isYawning ? 'text-amber-400 font-bold' : 'text-neutral-300'}>
                Mouth: {metrics?.yawn.isYawning ? 'YAWNING' : 'REST'}
              </span>
              <span className="text-emerald-400">
                CLAHE: ON
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Status Indicator */}
      <div className={`card-shadow rounded-xl p-4 border ${getStatusColor()} transition-all`}>
        <div className="flex items-center gap-3 mb-1">
          {getStatusIcon()}
          <span className="font-semibold text-foreground">{getStatusText()}</span>
        </div>
        <p className="text-xs opacity-90 pl-9">
          {getStatusSubtext()}
        </p>
      </div>

      {/* Alerts Log */}
      <div className="card-shadow rounded-xl bg-card border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-foreground flex items-center gap-2 text-sm">
            <AlertCircle size={16} className="text-primary" />
            Alerts & Event Log
          </h3>
          <span className="text-xs text-muted-foreground">{alerts.length} events</span>
        </div>
        <div className="divide-y divide-border max-h-56 overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-xs">
              No alerts recorded
            </div>
          ) : (
            alerts.map(alert => (
              <div key={alert.id} className="p-3 hover:bg-muted/30 transition-colors">
                <p className="text-xs font-medium text-foreground">{alert.message}</p>
                <p suppressHydrationWarning className="text-[10px] text-muted-foreground mt-0.5">{alert.time}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
