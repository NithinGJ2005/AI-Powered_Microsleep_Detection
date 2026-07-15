'use client'

import { Play, Square, Volume2, RotateCcw } from 'lucide-react'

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
}: RightPanelProps) {
  return (
    <div className="space-y-4">
      {/* Calibration Card */}
      <div className="card-shadow rounded-xl bg-card border border-border p-6">
        <h3 className="font-semibold text-foreground mb-6">Calibration & Settings</h3>

        <div className="space-y-6">
          {/* EAR Threshold */}
          <div>
            <label className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">EAR Threshold</span>
              <span className="text-sm text-accent font-mono">{threshold.toFixed(3)}</span>
            </label>
            <input
              type="range"
              min="0.15"
              max="0.35"
              step="0.01"
              value={threshold}
              onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Lower = more sensitive, Higher = less sensitive
            </p>
          </div>

          {/* Sensitivity */}
          <div>
            <label className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">Sensitivity</span>
              <span className="text-sm text-accent font-mono">{(sensitivity * 100).toFixed(0)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={sensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          {/* Alert Volume */}
          <div>
            <label className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground flex items-center gap-2">
                <Volume2 size={16} />
                Alert Volume
              </span>
              <span className="text-sm text-accent font-mono">{(alertVolume * 100).toFixed(0)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={alertVolume}
              onChange={(e) => onAlertVolumeChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="space-y-3">
        <button
          onClick={onStartStop}
          className={`w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
            isDetecting
              ? 'bg-red-500/80 hover:bg-red-600 text-white'
              : 'bg-primary/80 hover:bg-primary text-primary-foreground'
          } card-shadow border border-border`}
        >
          {isDetecting ? (
            <>
              <Square size={20} />
              Stop Detection
            </>
          ) : (
            <>
              <Play size={20} />
              Start Detection
            </>
          )}
        </button>

        <button
          onClick={onTestAlert}
          className="w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-secondary/80 hover:bg-secondary text-secondary-foreground card-shadow border border-border"
        >
          <RotateCcw size={20} />
          Test Alert
        </button>
      </div>

      {/* Info Card */}
      <div className="card-shadow rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-border/50 p-4">
        <h4 className="font-semibold text-foreground mb-2 text-sm">Tips</h4>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• Good lighting improves accuracy</li>
          <li>• Keep face centered in camera</li>
          <li>• Calibrate when well-rested</li>
          <li>• Test before critical tasks</li>
        </ul>
      </div>
    </div>
  )
}
