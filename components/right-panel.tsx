'use client'

import { useState } from 'react'
import { Play, Square, Volume2, RotateCcw, Sliders, ChevronDown, ChevronUp, Cpu } from 'lucide-react'

interface RightPanelProps {
  isDetecting: boolean
  threshold: number
  sensitivity: number
  alertVolume: number
  onThresholdChange: (value: number) => void
  onSensitivityChange: (value: number) => void
  onAlertVolumeChange: (value: number) => void
  onStartStop: () => void
  onTestAlert: () => void
  // Additional CV calibration settings
  headDropThreshold?: number
  onHeadDropThresholdChange?: (value: number) => void
  marThreshold?: number
  onMarThresholdChange?: (value: number) => void
  openCvEnabled?: boolean
  onOpenCvToggle?: (enabled: boolean) => void
}

export default function RightPanel({
  isDetecting,
  threshold,
  sensitivity,
  alertVolume,
  onThresholdChange,
  onSensitivityChange,
  onAlertVolumeChange,
  onStartStop,
  onTestAlert,
  headDropThreshold = -16,
  onHeadDropThresholdChange,
  marThreshold = 0.58,
  onMarThresholdChange,
  openCvEnabled = true,
  onOpenCvToggle
}: RightPanelProps) {
  const [showAdvancedCV, setShowAdvancedCV] = useState(false)

  return (
    <div className="space-y-4">
      {/* Primary Calibration Card */}
      <div className="card-shadow rounded-xl bg-card border border-border p-5">
        <h3 className="font-semibold text-foreground mb-4 text-sm flex items-center justify-between">
          <span>Calibration & Sensitivity</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-primary/10 text-primary font-mono">CV Config</span>
        </h3>

        <div className="space-y-5">
          {/* EAR Threshold */}
          <div>
            <label className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-foreground">EAR Eye Threshold</span>
              <span className="text-xs text-accent font-mono font-semibold">{threshold.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min="0.15"
              max="0.35"
              step="0.01"
              value={threshold}
              onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>0.15 (More sensitive)</span>
              <span>0.35 (Less sensitive)</span>
            </div>
          </div>

          {/* Sensitivity */}
          <div>
            <label className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-foreground">Detection Sensitivity</span>
              <span className="text-xs text-accent font-mono font-semibold">{(sensitivity * 100).toFixed(0)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={sensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          {/* Alert Volume */}
          <div>
            <label className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Volume2 size={14} />
                Alert Audio Volume
              </span>
              <span className="text-xs text-accent font-mono font-semibold">{(alertVolume * 100).toFixed(0)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={alertVolume}
              onChange={(e) => onAlertVolumeChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>
        </div>

        {/* Collapsible Advanced Computer Vision Tuning */}
        <div className="mt-5 pt-3 border-t border-border">
          <button
            onClick={() => setShowAdvancedCV(!showAdvancedCV)}
            className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Sliders size={13} className="text-primary" />
              Advanced CV Signals & OpenCV
            </span>
            {showAdvancedCV ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showAdvancedCV && (
            <div className="space-y-4 mt-3 pt-2 text-xs">
              {/* OpenCV CLAHE toggle */}
              <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/50">
                <div className="flex items-center gap-2">
                  <Cpu size={14} className="text-emerald-400" />
                  <div>
                    <p className="font-medium text-foreground text-[11px]">OpenCV CLAHE Preprocessing</p>
                    <p className="text-[10px] text-muted-foreground">Adaptive contrast & noise filter</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={openCvEnabled}
                  onChange={(e) => onOpenCvToggle?.(e.target.checked)}
                  className="rounded accent-primary h-4 w-4 cursor-pointer"
                />
              </div>

              {/* Head Drop Pitch Threshold */}
              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-muted-foreground">Head Drop Pitch Angle</span>
                  <span className="font-mono text-foreground font-semibold">{headDropThreshold}°</span>
                </label>
                <input
                  type="range"
                  min="-30"
                  max="-10"
                  step="1"
                  value={headDropThreshold}
                  onChange={(e) => onHeadDropThresholdChange?.(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <p className="text-[10px] text-muted-foreground mt-0.5">Triggers when head tilts downward</p>
              </div>

              {/* Yawn MAR Threshold */}
              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-muted-foreground">Yawn MAR Threshold</span>
                  <span className="font-mono text-foreground font-semibold">{marThreshold.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min="0.45"
                  max="0.75"
                  step="0.01"
                  value={marThreshold}
                  onChange={(e) => onMarThresholdChange?.(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <p className="text-[10px] text-muted-foreground mt-0.5">Mouth opening threshold for yawn</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="space-y-2.5">
        <button
          onClick={onStartStop}
          className={`w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
            isDetecting
              ? 'bg-red-500/80 hover:bg-red-600 text-white'
              : 'bg-primary/80 hover:bg-primary text-primary-foreground'
          } card-shadow border border-border text-sm`}
        >
          {isDetecting ? (
            <>
              <Square size={18} />
              Stop Detection
            </>
          ) : (
            <>
              <Play size={18} />
              Start Detection
            </>
          )}
        </button>

        <button
          onClick={onTestAlert}
          className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-secondary/80 hover:bg-secondary text-secondary-foreground card-shadow border border-border text-xs"
        >
          <RotateCcw size={16} />
          Test Multi-Tier Audio
        </button>
      </div>

      {/* System Methodology Card */}
      <div className="card-shadow rounded-xl bg-gradient-to-br from-primary/10 to-secondary/15 border border-border/60 p-4">
        <h4 className="font-semibold text-foreground mb-1.5 text-xs flex items-center gap-1.5">
          <span>Vision Pipeline Architecture</span>
        </h4>
        <ul className="text-[11px] text-muted-foreground space-y-1">
          <li>• <strong className="text-foreground">OpenCV CLAHE</strong>: Adaptive contrast under low-light</li>
          <li>• <strong className="text-foreground">MediaPipe 478</strong>: High-precision 3D facial mesh</li>
          <li>• <strong className="text-foreground">Temporal EAR</strong>: Filters blinks (&lt;350ms) vs microsleep</li>
          <li>• <strong className="text-foreground">3D Head Pose</strong>: Detects nodding off forward</li>
          <li>• <strong className="text-foreground">MAR Yawning</strong>: Sustained opening (&gt;1.2s)</li>
        </ul>
      </div>
    </div>
  )
}
