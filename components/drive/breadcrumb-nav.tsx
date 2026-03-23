'use client'

import { ChevronRightIcon, HomeIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

interface BreadcrumbNavProps {
  className?: string
  onNavigate: (folderId?: string) => void
  path: { id: string; name: string }[]
}

export function BreadcrumbNav({
  className,
  onNavigate,
  path,
}: BreadcrumbNavProps) {
  return (
    <nav className={cn('flex items-center gap-1 text-sm', className)}>
      <button
        className="flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onClick={() => onNavigate(undefined)}
      >
        <HomeIcon className="size-3.5" />
        My Drive
      </button>

      {path.map((item) => (
        <div className="flex items-center gap-1" key={item.id}>
          <ChevronRightIcon className="size-3.5 text-muted-foreground" />
          <button
            className="rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => onNavigate(item.id)}
          >
            {item.name}
          </button>
        </div>
      ))}
    </nav>
  )
}
