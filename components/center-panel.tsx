'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Activity, Eye, ScanFace } from 'lucide-react'

interface CenterPanelProps {
  earValue: number
  earHistory: number[]
  threshold: number
  isDetecting: boolean
  isMeshLocked?: boolean
  isModelLoading?: boolean
}

export default function CenterPanel({
  earValue,
  earHistory,
  threshold,
  isDetecting,
  isMeshLocked = false,
  isModelLoading = false
}: CenterPanelProps) {
  // Prepare data for chart
  const chartData = earHistory.map((value, index) => ({
    time: index,
    ear: parseFloat(value.toFixed(3))
  }))

  const getStatusBadge = () => {
    if (!isDetecting) {
      return { text: 'Offline', color: 'bg-muted text-muted-foreground' }
    }
    if (isModelLoading) {
      return { text: 'Loading AI Model...', color: 'bg-blue-500/20 text-blue-400 animate-pulse' }
    }
    if (!isMeshLocked) {
      return { text: 'Detecting Eyes...', color: 'bg-yellow-500/20 text-yellow-400' }
    }
    return { text: '● Eye Mesh Locked (Measuring)', color: 'bg-green-500/20 text-green-400' }
  }

  const badge = getStatusBadge()

  return (
    <div className="space-y-4">
      {/* Current EAR Value Card */}
      <div className="card-shadow rounded-xl bg-card border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Activity size={20} className="text-accent" />
            Eye Aspect Ratio (EAR)
          </h2>
          <div className={`text-xs font-medium px-3 py-1 rounded-full ${badge.color}`}>
            {badge.text}
          </div>
        </div>

        <div className="flex items-end gap-6">
          <div>
            <div className="text-5xl font-bold text-accent mb-2">
              {isDetecting && !isMeshLocked
                ? '--'
                : earValue.toFixed(3)}
            </div>
            <p className="text-sm text-muted-foreground">
              {isDetecting && !isMeshLocked ? 'Waiting for eye lock' : 'Current Value'}
            </p>
          </div>

          <div className="flex-1 flex gap-4">
            <div>
              <div className="text-lg font-semibold text-foreground">{threshold.toFixed(3)}</div>
              <p className="text-xs text-muted-foreground">Threshold</p>
            </div>
            <div>
              <div className="text-lg font-semibold text-foreground">0.550</div>
              <p className="text-xs text-muted-foreground">Max</p>
            </div>
            <div>
              <div className="text-lg font-semibold text-foreground">0.150</div>
              <p className="text-xs text-muted-foreground">Min</p>
            </div>
          </div>
        </div>
      </div>

      {/* EAR Graph */}
      <div className="card-shadow rounded-xl bg-card border border-border p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">Real-time Trend</h3>
          {isDetecting && isMeshLocked && (
            <span className="text-xs text-green-400 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
              Live Measuring
            </span>
          )}
        </div>

        <div className="w-full h-64 relative">
          {/* Informational overlay when eyes are not locked */}
          {isDetecting && !isMeshLocked && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-card/85 backdrop-blur-xs rounded-lg text-center p-4">
              {isModelLoading ? (
                <>
                  <ScanFace size={32} className="text-primary mb-2 animate-bounce" />
                  <p className="text-sm font-medium text-foreground">Initializing Vision AI</p>
                  <p className="text-xs text-muted-foreground mt-1">Processing time is not counted as microsleep</p>
                </>
              ) : (
                <>
                  <Eye size={32} className="text-yellow-400 mb-2" />
                  <p className="text-sm font-medium text-foreground">Align Face in Camera</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                    Graph and fatigue metrics measure only after eye mesh is detected
                  </p>
                </>
              )}
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis 
                dataKey="time" 
                stroke="rgba(255,255,255,0.4)"
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="rgba(255,255,255,0.4)"
                domain={[0.1, 0.6]}
                style={{ fontSize: '12px' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(21, 24, 82, 0.9)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                formatter={(value: any) => value.toFixed(3)}
              />
              <ReferenceLine
                y={threshold}
                stroke="rgba(255, 165, 0, 0.5)"
                strokeDasharray="5 5"
                label={{ value: 'Threshold', position: 'right', fill: 'rgba(255, 165, 0, 0.7)', fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey="ear"
                stroke="url(#colorGradient)"
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
              />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(260, 100%, 65%)" />
                  <stop offset="95%" stopColor="hsl(260, 100%, 45%)" />
                </linearGradient>
              </defs>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
