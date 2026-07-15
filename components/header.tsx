'use client'

import { Moon, Sun, Settings } from 'lucide-react'
import { useState } from 'react'

interface HeaderProps {
  onSettingsClick: () => void
}

export default function Header({ onSettingsClick }: HeaderProps) {
  const [isDark, setIsDark] = useState(true)

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm">
      <div className="px-4 md:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">MS</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            Microsleep Detection System
          </h1>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun size={20} className="text-muted-foreground" />
            ) : (
              <Moon size={20} className="text-muted-foreground" />
            )}
          </button>

          <button
            onClick={onSettingsClick}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Settings"
          >
            <Settings size={20} className="text-muted-foreground" />
          </button>
        </div>
      </div>
    </header>
  )
}
