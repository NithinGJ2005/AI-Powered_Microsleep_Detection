'use client'

import { X, AlertTriangle, Check, AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  type: 'success' | 'warning' | 'error'
  onClose: () => void
}

export function Toast({ message, type, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      onClose()
    }, 3000)

    return () => clearTimeout(timer)
  }, [onClose])

  const getStyles = () => {
    switch (type) {
      case 'success':
        return 'bg-green-500/20 border-green-500/50 text-green-400'
      case 'warning':
        return 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
      case 'error':
        return 'bg-red-500/20 border-red-500/50 text-red-400'
    }
  }

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <Check size={20} />
      case 'warning':
        return <AlertTriangle size={20} />
      case 'error':
        return <AlertCircle size={20} />
    }
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`card-shadow rounded-xl border px-4 py-3 flex items-center gap-3 max-w-sm animate-in slide-in-from-bottom-5 ${getStyles()}`}>
        {getIcon()}
        <p className="text-sm font-medium flex-1">{message}</p>
        <button
          onClick={() => {
            setIsVisible(false)
            onClose()
          }}
          className="opacity-70 hover:opacity-100 transition-opacity"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
