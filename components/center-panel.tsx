'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Activity } from 'lucide-react'

interface CenterPanelProps {
  earValue: number
  earHistory: number[]
  threshold: number
  isDetecting: boolean
}

export default function CenterPanel({ earValue, earHistory, threshold, isDetecting }: CenterPanelProps) {
  // Prepare data for chart
  const chartData = earHistory.map((value, index) => ({
    time: index,
    ear: parseFloat(value.toFixed(3))
  }))

  return (
    <div className="space-y-4">
      {/* Current EAR Value Card */}
      <div className="card-shadow rounded-xl bg-card border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Activity size={20} className="text-accent" />
            Eye Aspect Ratio (EAR)
          </h2>
          <div className={`text-sm px-3 py-1 rounded-full ${isDetecting ? 'bg-green-500/20 text-green-400' : 'bg-muted text-muted-foreground'}`}>
            {isDetecting ? 'Live' : 'Offline'}
          </div>
        </div>

        <div className="flex items-end gap-6">
          <div>
            <div className="text-5xl font-bold text-accent mb-2">
              {earValue.toFixed(3)}
            </div>
            <p className="text-sm text-muted-foreground">Current Value</p>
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
      <div className="card-shadow rounded-xl bg-card border border-border p-6">
        <h3 className="font-semibold text-foreground mb-4">Real-time Trend</h3>
        <div className="w-full h-64">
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
