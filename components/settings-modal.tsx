'use client'

import { X, Settings } from 'lucide-react'

interface SettingsModalProps {
  onClose: () => void
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="card-shadow rounded-xl bg-card border border-border max-w-md w-full p-6 animate-in zoom-in-95">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Settings size={24} className="text-accent" />
            Advanced Settings
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <h3 className="font-semibold text-foreground mb-2">System Health</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>• Camera: <span className="text-green-400">Connected</span></p>
              <p>• Processing: <span className="text-green-400">Optimal</span></p>
              <p>• AI Model: <span className="text-green-400">Loaded</span></p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <h3 className="font-semibold text-foreground mb-2">Preferences</h3>
            <label className="flex items-center gap-3 text-sm mb-3">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
              <span className="text-foreground">Enable desktop notifications</span>
            </label>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
              <span className="text-foreground">Log all alerts</span>
            </label>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-4 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
