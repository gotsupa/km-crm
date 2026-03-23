'use client'

import {
  DownloadIcon,
  ExternalLinkIcon,
  FileWarningIcon,
  Loader2Icon,
  XIcon,
} from 'lucide-react'
import { useState } from 'react'

import type { DriveFile } from '@/hooks/use-drive'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface FilePreviewDialogProps {
  file: DriveFile | null
  onOpenChange: (open: boolean) => void
  open: boolean
}

export function FilePreviewDialog({
  file,
  onOpenChange,
  open,
}: FilePreviewDialogProps) {
  if (!file) return null

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-3xl gap-0 p-0" showCloseButton={false}>
        {/* Header */}
        <DialogHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3">
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate text-sm font-medium">
              {file.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {file.mimeType}
            </DialogDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {file.webViewLink && (
              <Button
                onClick={() => window.open(file.webViewLink, '_blank')}
                size="icon-sm"
                title="Open in Google Drive"
                variant="ghost"
              >
                <ExternalLinkIcon className="size-3.5" />
              </Button>
            )}
            <Button
              onClick={() =>
                window.open(`/api/drive/preview?fileId=${file.id}`, '_blank')
              }
              size="icon-sm"
              title="Download"
              variant="ghost"
            >
              <DownloadIcon className="size-3.5" />
            </Button>
            <Button
              onClick={() => onOpenChange(false)}
              size="icon-sm"
              variant="ghost"
            >
              <XIcon className="size-3.5" />
            </Button>
          </div>
        </DialogHeader>

        {/* Preview Content */}
        <div className="overflow-hidden p-4">
          <PreviewContent file={file} key={file.id} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

function getPreviewType(
  mimeType: string
): 'audio' | 'google-doc' | 'image' | 'pdf' | 'text' | 'unsupported' | 'video' {
  // Google Workspace types → exported as PDF
  if (
    mimeType === 'application/vnd.google-apps.document' ||
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType === 'application/vnd.google-apps.presentation'
  ) {
    return 'google-doc'
  }
  if (mimeType === 'application/vnd.google-apps.drawing') return 'image'
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType === 'application/pdf') return 'pdf'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'
  if (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml'
  ) {
    return 'text'
  }
  return 'unsupported'
}

function PreviewContent({ file }: { file: DriveFile }) {
  const [isLoading, setIsLoading] = useState(true)
  const [textContent, setTextContent] = useState<null | string>(null)
  const [error, setError] = useState(false)

  const previewType = getPreviewType(file.mimeType)
  const previewUrl = `/api/drive/preview?fileId=${file.id}`

  if (previewType === 'unsupported') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <FileWarningIcon className="size-12 opacity-30" />
        <p className="text-sm">Preview not available for this file type</p>
        <p className="text-xs">{file.mimeType}</p>
        {file.webViewLink && (
          <Button
            className="mt-2 gap-2"
            onClick={() => window.open(file.webViewLink, '_blank')}
            size="sm"
            variant="outline"
          >
            <ExternalLinkIcon className="size-3.5" />
            Open in Google Drive
          </Button>
        )}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <FileWarningIcon className="size-12 opacity-30" />
        <p className="text-sm">Failed to load preview</p>
        {file.webViewLink && (
          <Button
            className="mt-2 gap-2"
            onClick={() => window.open(file.webViewLink, '_blank')}
            size="sm"
            variant="outline"
          >
            <ExternalLinkIcon className="size-3.5" />
            Open in Google Drive
          </Button>
        )}
      </div>
    )
  }

  if (previewType === 'text') {
    if (textContent === null) {
      fetch(previewUrl)
        .then((res) => res.text())
        .then(setTextContent)
        .catch(() => setError(true))
        .finally(() => setIsLoading(false))
    }

    return (
      <div className="relative min-h-[200px]">
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {textContent !== null && (
          <pre className="max-h-[60vh] overflow-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
            {textContent}
          </pre>
        )}
      </div>
    )
  }

  if (previewType === 'image') {
    return (
      <div className="relative flex min-h-[200px] items-center justify-center">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={file.name}
          className="max-h-[65vh] max-w-full rounded-md object-contain"
          onError={() => {
            setIsLoading(false)
            setError(true)
          }}
          onLoad={() => setIsLoading(false)}
          src={previewUrl}
        />
      </div>
    )
  }

  if (previewType === 'pdf' || previewType === 'google-doc') {
    return (
      <div className="relative min-h-[200px]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/50">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
        <iframe
          className="h-[65vh] w-full rounded-md border"
          onError={() => {
            setIsLoading(false)
            setError(true)
          }}
          onLoad={() => setIsLoading(false)}
          src={previewUrl}
          title={file.name}
        />
      </div>
    )
  }

  if (previewType === 'video') {
    return (
      <div className="flex items-center justify-center">
        <video
          className="max-h-[65vh] max-w-full rounded-md"
          controls
          onError={() => {
            setIsLoading(false)
            setError(true)
          }}
          onLoadedData={() => setIsLoading(false)}
          src={previewUrl}
        >
          Your browser does not support video playback.
        </video>
      </div>
    )
  }

  if (previewType === 'audio') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-8">
        <p className="text-sm font-medium">{file.name}</p>
        <audio
          className="w-full max-w-md"
          controls
          onError={() => {
            setIsLoading(false)
            setError(true)
          }}
          onLoadedData={() => setIsLoading(false)}
          src={previewUrl}
        >
          Your browser does not support audio playback.
        </audio>
      </div>
    )
  }

  return null
}
