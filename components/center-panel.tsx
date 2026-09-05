'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Activity, Eye, ScanFace, Compass, Smile, Zap, ShieldCheck } from 'lucide-react'
import { DrowsinessMetrics } from '@/lib/types'

interface CenterPanelProps {
  earValue: number
  earHistory: number[]
  threshold: number
  isDetecting: boolean
  isMeshLocked?: boolean
  isModelLoading?: boolean
  metrics?: DrowsinessMetrics
  scoreHistory?: number[]
}

export default function CenterPanel({
  earValue,
  earHistory,
  threshold,
  isDetecting,
  isMeshLocked = false,
  isModelLoading = false,
  metrics,
  scoreHistory = []
}: CenterPanelProps) {
  // Merge EAR and Score history for dual-axis chart
  const chartData = earHistory.map((value, index) => ({
    time: index,
    ear: parseFloat(value.toFixed(3)),
    score: scoreHistory[index] !== undefined ? scoreHistory[index] : 0
  }))

  const getStatusBadge = () => {
    if (!isDetecting) {
      return { text: 'Offline', color: 'bg-muted text-muted-foreground' }
    }
    if (isModelLoading) {
      return { text: 'Loading Vision AI Models...', color: 'bg-blue-500/20 text-blue-400 animate-pulse' }
    }
    if (!isMeshLocked) {
      return { text: 'Aligning & Locking 478 Mesh...', color: 'bg-yellow-500/20 text-yellow-400' }
    }
    return { text: '● 3D Mesh Locked & Measuring', color: 'bg-green-500/20 text-green-400' }
  }

  const badge = getStatusBadge()

  const drowsinessScore = metrics?.drowsinessScore ?? 0

  // Score color helper
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-500'
    if (score >= 60) return 'text-orange-400'
    if (score >= 30) return 'text-yellow-400'
    return 'text-emerald-400'
  }

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-red-500 shadow-red-500/50'
    if (score >= 60) return 'bg-orange-500 shadow-orange-500/50'
    if (score >= 30) return 'bg-yellow-400 shadow-yellow-400/50'
    return 'bg-emerald-400 shadow-emerald-400/50'
  }

  return (
    <div className="space-y-4">
      {/* Combined Drowsiness Score & EAR Overview Card */}
      <div className="card-shadow rounded-xl bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <ShieldCheck size={18} className="text-primary" />
            Computer Vision Drowsiness Engine
          </h2>
          <div className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${badge.color}`}>
            {badge.text}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Main Drowsiness Score Gauge */}
          <div className="md:col-span-6 p-4 rounded-xl bg-muted/40 border border-border/60">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Zap size={14} className="text-amber-400" />
                Combined Drowsiness Score
              </span>
              <span className="text-xs font-mono text-muted-foreground">0 - 100</span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className={`text-4xl font-extrabold tracking-tight ${getScoreColor(drowsinessScore)}`}>
                {isDetecting && isMeshLocked ? drowsinessScore : '--'}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                {isDetecting && isMeshLocked 
                  ? drowsinessScore >= 80 ? 'MICROSLEEP RISK' : drowsinessScore >= 60 ? 'HIGH DROWSINESS' : drowsinessScore >= 30 ? 'MILD DROWSY' : 'AWAKE & FOCUSED'
                  : 'Standing By'}
              </span>
            </div>

            {/* Visual Gauge Bar */}
            <div className="w-full bg-neutral-800 rounded-full h-2.5 overflow-hidden p-0.5 border border-white/5">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${getScoreBarColor(drowsinessScore)}`}
                style={{ width: `${isDetecting && isMeshLocked ? Math.max(3, drowsinessScore) : 0}%` }}
              />
            </div>
            
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5 font-mono">
              <span className="text-emerald-400">0 Awake</span>
              <span className="text-yellow-400">30 Mild</span>
              <span className="text-orange-400">60 High</span>
              <span className="text-red-400">80+ Microsleep</span>
            </div>
          </div>

          {/* Real-Time EAR Metric */}
          <div className="md:col-span-6 p-4 rounded-xl bg-muted/40 border border-border/60">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Activity size={14} className="text-accent" />
                Eye Aspect Ratio (EAR)
              </span>
              <span className="text-xs font-mono text-muted-foreground">Threshold: {threshold.toFixed(2)}</span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-4xl font-extrabold tracking-tight text-accent">
                {isDetecting && isMeshLocked ? earValue.toFixed(3) : '--'}
              </span>
              <span className="text-xs text-muted-foreground">
                {isDetecting && isMeshLocked 
                  ? (earValue < threshold ? '⚠️ Below Threshold (Closed)' : 'Normal Open')
                  : 'Waiting for eye mesh'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-border/50 text-xs">
              <div>
                <span className="text-muted-foreground block text-[10px]">Threshold</span>
                <span className="font-semibold text-foreground">{threshold.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Closed Time</span>
                <span className="font-semibold text-foreground font-mono">
                  {metrics?.ear.closureDurationMs ? `${metrics.ear.closureDurationMs}ms` : '0ms'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Blink Count</span>
                <span className="font-semibold text-foreground font-mono">
                  {metrics?.ear.blinkCount ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Signal Real-time Trend Chart */}
      <div className="card-shadow rounded-xl bg-card border border-border p-5 relative">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <h3 className="font-semibold text-foreground text-sm">Real-time Multimodal Trend</h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-purple-400">
                <span className="w-2.5 h-1 bg-purple-500 rounded" /> EAR (Left Axis)
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2.5 h-1 bg-emerald-400 rounded" /> Drowsiness Score (Right Axis)
              </span>
            </div>
          </div>

          {isDetecting && isMeshLocked && (
            <span className="text-xs text-green-400 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
              Live Computer Vision Feed
            </span>
          )}
        </div>

        <div className="w-full h-56 relative">
          {isDetecting && !isMeshLocked && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-card/85 backdrop-blur-xs rounded-lg text-center p-4">
              {isModelLoading ? (
                <>
                  <ScanFace size={32} className="text-primary mb-2 animate-bounce" />
                  <p className="text-sm font-medium text-foreground">Initializing MediaPipe & OpenCV.js WASM</p>
                  <p className="text-xs text-muted-foreground mt-1">Calibration frames are not counted as microsleep</p>
                </>
              ) : (
                <>
                  <Eye size={32} className="text-yellow-400 mb-2" />
                  <p className="text-sm font-medium text-foreground">Position Face in Camera</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                    Multi-signal computer vision activates once facial landmarks lock
                  </p>
                </>
              )}
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
              <XAxis 
                dataKey="time" 
                stroke="rgba(255,255,255,0.3)"
                style={{ fontSize: '11px' }}
              />
              {/* Left Y Axis for EAR */}
              <YAxis 
                yAxisId="left"
                stroke="rgba(168, 85, 247, 0.7)"
                domain={[0.1, 0.55]}
                style={{ fontSize: '11px' }}
              />
              {/* Right Y Axis for Drowsiness Score */}
              <YAxis 
                yAxisId="right"
                orientation="right"
                stroke="rgba(52, 211, 153, 0.7)"
                domain={[0, 100]}
                style={{ fontSize: '11px' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '12px'
                }}
                formatter={(value: any, name: any) => [
                  typeof value === 'number' ? (name === 'ear' ? value.toFixed(3) : Math.round(value)) : value,
                  name === 'ear' ? 'Eye Aspect Ratio' : 'Drowsiness Score'
                ]}
              />
              <ReferenceLine
                yAxisId="left"
                y={threshold}
                stroke="rgba(249, 115, 22, 0.7)"
                strokeDasharray="4 4"
                label={{ value: 'EAR Thresh', position: 'insideTopLeft', fill: 'rgba(249, 115, 22, 0.8)', fontSize: 10 }}
              />
              <ReferenceLine
                yAxisId="right"
                y={80}
                stroke="rgba(239, 68, 68, 0.7)"
                strokeDasharray="4 4"
                label={{ value: 'Microsleep Risk', position: 'insideTopRight', fill: 'rgba(239, 68, 68, 0.8)', fontSize: 10 }}
              />
              {/* EAR Line */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="ear"
                stroke="#a855f7"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {/* Drowsiness Score Line */}
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="score"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Multimodal CV Signals Grid (Head Pose, Yawning, OpenCV Engine) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. 3D Head Pose Card */}
        <div className="p-3.5 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Compass size={14} className="text-purple-400" />
              3D Head Pose
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              metrics?.headPose.isHeadDropping ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-green-500/10 text-green-400'
            }`}>
              {metrics?.headPose.isHeadDropping ? 'HEAD DROPPING' : 'UPRIGHT'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center py-1">
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Pitch</span>
              <span className={`font-mono text-xs font-semibold ${metrics?.headPose.isHeadDropping ? 'text-red-400' : 'text-foreground'}`}>
                {metrics?.headPose.pitch !== undefined ? `${metrics.headPose.pitch}°` : '0°'}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Yaw</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {metrics?.headPose.yaw !== undefined ? `${metrics.headPose.yaw}°` : '0°'}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Roll</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {metrics?.headPose.roll !== undefined ? `${metrics.headPose.roll}°` : '0°'}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5">
            Detects nodding forward & sideways head tilt fatigue
          </p>
        </div>

        {/* 2. Mouth & Yawn Analysis Card */}
        <div className="p-3.5 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Smile size={14} className="text-sky-400" />
              Yawning (MAR)
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              metrics?.yawn.isYawning ? 'bg-amber-500/20 text-amber-400 animate-bounce' : 'bg-muted text-muted-foreground'
            }`}>
              {metrics?.yawn.isYawning ? 'YAWNING' : 'RESTING'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center py-1">
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">MAR</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {metrics?.yawn.mar !== undefined ? metrics.yawn.mar.toFixed(2) : '0.20'}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Yawns</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {metrics?.yawn.yawnCount ?? 0}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Duration</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {metrics?.yawn.yawnDurationMs ? `${(metrics.yawn.yawnDurationMs / 1000).toFixed(1)}s` : '0s'}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5">
            Distinguishes speech from sustained fatigue yawning
          </p>
        </div>

        {/* 3. OpenCV Preprocessing & Performance Card */}
        <div className="p-3.5 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Activity size={14} className="text-emerald-400" />
              OpenCV.js Engine
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-500/10 text-emerald-400">
              {metrics?.openCvActive ? 'CLAHE ACTIVE' : 'READY'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center py-1">
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">FPS</span>
              <span className="font-mono text-xs font-semibold text-emerald-400">
                {metrics?.fps ?? 0}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Lighting</span>
              <span className="font-mono text-xs font-semibold text-foreground capitalize">
                {metrics?.lightingCondition ?? 'Normal'}
              </span>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <span className="text-[10px] text-muted-foreground block">Adaptive</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                8x8 Grid
              </span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5">
            WASM CLAHE contrast enhancement for dark/uneven light
          </p>
        </div>
      </div>
    </div>
  )
}
