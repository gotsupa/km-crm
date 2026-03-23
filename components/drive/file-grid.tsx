'use client'

import {
  ArchiveIcon,
  ExternalLinkIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  MoreVerticalIcon,
  MusicIcon,
  PenIcon,
  PresentationIcon,
  Trash2Icon,
  VideoIcon,
} from 'lucide-react'

import type { ViewMode } from '@/components/drive/toolbar'
import type { DriveFile } from '@/hooks/use-drive'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface FileGridProps {
  className?: string
  files: DriveFile[]
  onDelete: (fileId: string, isFolder?: boolean) => void
  onNavigate: (folderId: string) => void
  onPreview: (file: DriveFile) => void
  onRename: (fileId: string, currentName: string) => void
  viewMode: ViewMode
}

export function FileGrid({
  className,
  files,
  onDelete,
  onNavigate,
  onPreview,
  onRename,
  viewMode,
}: FileGridProps) {
  if (files.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
        <FolderIcon className="size-12 opacity-30" />
        <p className="text-sm">This folder is empty</p>
        <p className="text-xs">
          Upload files or create a new folder to get started
        </p>
      </div>
    )
  }

  if (viewMode === 'grid') {
    return (
      <div
        className={cn(
          'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
          className
        )}
      >
        {files.map((file) => (
          <button
            className="group relative flex flex-col items-center gap-2 rounded-lg border border-transparent p-3 text-center transition-all hover:border-border hover:bg-muted/50"
            key={file.id}
            onClick={() => {
              if (file.isFolder) {
                onNavigate(file.id)
              } else {
                onPreview(file)
              }
            }}
          >
            <div className="absolute top-1 right-1">
              <FileContextMenu
                file={file}
                onDelete={onDelete}
                onRename={onRename}
              />
            </div>
            {getFileIcon(file.mimeType, file.isFolder)}
            <span className="w-full truncate text-xs font-medium">
              {file.name}
            </span>
          </button>
        ))}
      </div>
    )
  }

  // List view
  return (
    <div className={cn('flex flex-col', className)}>
      <div className="grid grid-cols-[1fr_100px_120px_40px] gap-2 border-b px-3 py-2 text-xs font-medium text-muted-foreground">
        <span>Name</span>
        <span>Size</span>
        <span>Modified</span>
        <span />
      </div>
      {files.map((file) => (
        <button
          className="group grid grid-cols-[1fr_100px_120px_40px] items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50"
          key={file.id}
          onClick={() => {
            if (file.isFolder) {
              onNavigate(file.id)
            } else {
              onPreview(file)
            }
          }}
        >
          <span className="flex items-center gap-2 truncate">
            {getFileIconSmall(file.mimeType, file.isFolder)}
            <span className="truncate">{file.name}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            {file.isFolder ? '—' : formatFileSize(file.size)}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDate(file.modifiedTime)}
          </span>
          <FileContextMenu
            file={file}
            onDelete={onDelete}
            onRename={onRename}
          />
        </button>
      ))}
    </div>
  )
}

function FileContextMenu({
  file,
  onDelete,
  onRename,
}: {
  file: DriveFile
  onDelete: (fileId: string, isFolder?: boolean) => void
  onRename: (fileId: string, currentName: string) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            className="opacity-0 group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
            size="icon-xs"
            variant="ghost"
          />
        }
      >
        <MoreVerticalIcon className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={(e) => {
            e.stopPropagation()
            onRename(file.id, file.name)
          }}
        >
          <PenIcon className="size-4" />
          Rename
        </DropdownMenuItem>
        {file.webViewLink && (
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation()
              window.open(file.webViewLink, '_blank')
            }}
          >
            <ExternalLinkIcon className="size-4" />
            Open in Drive
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="text-destructive"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(file.id, file.isFolder)
          }}
        >
          <Trash2Icon className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatFileSize(bytes?: string) {
  if (!bytes) return '—'
  const size = parseInt(bytes)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024)
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function getFileIcon(mimeType: string, isFolder: boolean) {
  if (isFolder) return <FolderIcon className="size-10 text-blue-500" />
  if (mimeType.startsWith('image/'))
    return <ImageIcon className="size-10 text-green-500" />
  if (mimeType.startsWith('video/'))
    return <VideoIcon className="size-10 text-purple-500" />
  if (mimeType.startsWith('audio/'))
    return <MusicIcon className="size-10 text-pink-500" />
  if (mimeType.includes('spreadsheet') || mimeType.includes('csv'))
    return <FileSpreadsheetIcon className="size-10 text-emerald-600" />
  if (mimeType.includes('presentation'))
    return <PresentationIcon className="size-10 text-orange-500" />
  if (
    mimeType.includes('pdf') ||
    mimeType.includes('document') ||
    mimeType.includes('text')
  )
    return <FileTextIcon className="size-10 text-red-500" />
  if (mimeType.includes('zip') || mimeType.includes('archive'))
    return <ArchiveIcon className="size-10 text-yellow-600" />
  return <FileIcon className="size-10 text-muted-foreground" />
}

function getFileIconSmall(mimeType: string, isFolder: boolean) {
  if (isFolder) return <FolderIcon className="size-4 text-blue-500" />
  if (mimeType.startsWith('image/'))
    return <ImageIcon className="size-4 text-green-500" />
  if (mimeType.startsWith('video/'))
    return <VideoIcon className="size-4 text-purple-500" />
  if (mimeType.startsWith('audio/'))
    return <MusicIcon className="size-4 text-pink-500" />
  if (mimeType.includes('spreadsheet') || mimeType.includes('csv'))
    return <FileSpreadsheetIcon className="size-4 text-emerald-600" />
  if (mimeType.includes('presentation'))
    return <PresentationIcon className="size-4 text-orange-500" />
  if (
    mimeType.includes('pdf') ||
    mimeType.includes('document') ||
    mimeType.includes('text')
  )
    return <FileTextIcon className="size-4 text-red-500" />
  if (mimeType.includes('zip') || mimeType.includes('archive'))
    return <ArchiveIcon className="size-4 text-yellow-600" />
  return <FileIcon className="size-4 text-muted-foreground" />
}
