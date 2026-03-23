'use client'

import {
  FolderPlusIcon,
  LayoutGridIcon,
  LayoutListIcon,
  SearchIcon,
  SparklesIcon,
  UploadIcon,
} from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type ViewMode = 'grid' | 'list'

interface ToolbarProps {
  onNewFolder: () => void
  onSearchChange: (query: string) => void
  onSearchOpen?: () => void
  onUpload: () => void
  onViewModeChange: (mode: ViewMode) => void
  searchQuery: string
  viewMode: ViewMode
}

export function Toolbar({
  onNewFolder,
  onSearchChange,
  onSearchOpen,
  onUpload,
  onViewModeChange,
  searchQuery,
  viewMode,
}: ToolbarProps) {
  const [showSearch, setShowSearch] = useState(false)

  return (
    <div className="flex items-center gap-2">
      <Button onClick={onUpload} size="sm" variant="default">
        <UploadIcon className="size-4" data-icon="inline-start" />
        Upload
      </Button>
      <Button onClick={onNewFolder} size="sm" variant="outline">
        <FolderPlusIcon className="size-4" data-icon="inline-start" />
        New Folder
      </Button>

      {onSearchOpen && (
        <Button onClick={onSearchOpen} size="sm" variant="outline">
          <SparklesIcon className="size-4" data-icon="inline-start" />
          AI Search
          <kbd className="ml-1 hidden rounded border bg-muted px-1 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
            ⌘K
          </kbd>
        </Button>
      )}

      <div className="ml-auto flex items-center gap-1">
        {showSearch ? (
          <Input
            autoFocus
            className="h-7 w-48"
            onBlur={() => {
              if (!searchQuery) setShowSearch(false)
            }}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search files..."
            value={searchQuery}
          />
        ) : (
          <Button
            onClick={() => setShowSearch(true)}
            size="icon-sm"
            variant="ghost"
          >
            <SearchIcon className="size-4" />
          </Button>
        )}

        <Button
          className="data-active:bg-muted"
          data-active={viewMode === 'grid' || undefined}
          onClick={() => onViewModeChange('grid')}
          size="icon-sm"
          variant="ghost"
        >
          <LayoutGridIcon className="size-4" />
        </Button>
        <Button
          className="data-active:bg-muted"
          data-active={viewMode === 'list' || undefined}
          onClick={() => onViewModeChange('list')}
          size="icon-sm"
          variant="ghost"
        >
          <LayoutListIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
