'use client'

import { AlertCircle, Eye, AlertTriangle, CheckCircle2 } from 'lucide-react'

interface LeftPanelProps {
  status: string
  alerts: Array<{ id: string; message: string; time: string }>
}

export default function LeftPanel({ status, alerts }: LeftPanelProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'awake':
        return 'bg-green-500/20 border-green-500/50'
      case 'drowsy':
        return 'bg-yellow-500/20 border-yellow-500/50'
      case 'microsleep':
        return 'bg-red-500/20 border-red-500/50'
      default:
        return 'bg-muted'
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'awake':
        return <CheckCircle2 size={24} className="text-green-400" />
      case 'drowsy':
        return <AlertTriangle size={24} className="text-yellow-400" />
      case 'microsleep':
        return <AlertCircle size={24} className="text-red-400" />
      default:
        return <Eye size={24} className="text-muted-foreground" />
    }
  }

  const getStatusText = () => {
    return status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')
  }

  return (
    <div className="space-y-4">
      {/* Webcam Preview */}
      <div className="card-shadow rounded-xl overflow-hidden bg-card border border-border">
        <div className="aspect-video bg-gradient-to-br from-muted/50 to-muted/30 flex items-center justify-center">
          <div className="text-center">
            <Eye size={48} className="mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Camera Feed</p>
            <p className="text-xs text-muted-foreground mt-1">Connect your webcam</p>
          </div>
        </div>
      </div>

      {/* Status Indicator */}
      <div className={`card-shadow rounded-xl p-4 border border-border ${getStatusColor()} transition-all`}>
        <div className="flex items-center gap-3 mb-2">
          {getStatusIcon()}
          <span className="font-semibold text-foreground">{getStatusText()}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {status === 'awake' && 'You are alert and focused'}
          {status === 'drowsy' && 'Increased fatigue detected'}
          {status === 'microsleep' && 'Critical - Immediate intervention needed'}
        </p>
      </div>

      {/* Alerts Log */}
      <div className="card-shadow rounded-xl bg-card border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <AlertCircle size={18} className="text-accent" />
            Alerts Log
          </h3>
        </div>
        <div className="divide-y divide-border max-h-64 overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No alerts yet
            </div>
          ) : (
            alerts.map(alert => (
              <div key={alert.id} className="p-3 hover:bg-muted/30 transition-colors">
                <p className="text-sm text-foreground">{alert.message}</p>
                <p className="text-xs text-muted-foreground mt-1">{alert.time}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
