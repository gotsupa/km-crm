'use client'

import { CloudIcon, HardDriveIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export type StorageSource = 'google-drive' | 'local'

interface StorageToggleProps {
  className?: string
  onChange: (value: StorageSource) => void
  value: StorageSource
}

export function StorageToggle({
  className,
  onChange,
  value,
}: StorageToggleProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg bg-muted p-1 text-sm',
        className
      )}
    >
      <button
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all',
          value === 'google-drive'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
        onClick={() => onChange('google-drive')}
      >
        <CloudIcon className="size-4" />
        Google Drive
      </button>
      <button
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all',
          value === 'local'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
        onClick={() => onChange('local')}
      >
        <HardDriveIcon className="size-4" />
        Local
      </button>
    </div>
  )
}
