'use client'

import {
  CheckCircle2Icon,
  FileIcon,
  Loader2Icon,
  SparklesIcon,
  UploadIcon,
  XCircleIcon,
} from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

import type { UploadResult } from '@/hooks/use-drive'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

interface FileUploadDialogProps {
  onOpenChange: (open: boolean) => void
  onUpload: (
    file: File,
    skipCategorization?: boolean
  ) => Promise<null | UploadResult>
  open: boolean
}

interface UploadItem {
  error?: string
  file: File
  progress: number
  result?: UploadResult
  status: 'categorizing' | 'done' | 'error' | 'pending' | 'uploading'
}

export function FileUploadDialog({
  onOpenChange,
  onUpload,
  open,
}: FileUploadDialogProps) {
  const [items, setItems] = useState<UploadItem[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback(
    async (fileList: FileList) => {
      const newItems: UploadItem[] = Array.from(fileList).map((file) => ({
        file,
        progress: 0,
        status: 'pending' as const,
      }))

      setItems((prev) => [...prev, ...newItems])

      // Upload files in parallel
      await Promise.all(
        newItems.map(async (item) => {
          setItems((prev) =>
            prev.map((i) =>
              i.file === item.file
                ? { ...i, progress: 20, status: 'uploading' }
                : i
            )
          )

          setItems((prev) =>
            prev.map((i) =>
              i.file === item.file
                ? { ...i, progress: 50, status: 'categorizing' }
                : i
            )
          )

          const result = await onUpload(item.file)

          if (result) {
            setItems((prev) =>
              prev.map((i) =>
                i.file === item.file
                  ? { ...i, progress: 100, result, status: 'done' }
                  : i
              )
            )
          } else {
            setItems((prev) =>
              prev.map((i) =>
                i.file === item.file
                  ? {
                      ...i,
                      error: 'Upload failed',
                      progress: 100,
                      status: 'error',
                    }
                  : i
              )
            )
          }
        })
      )
    },
    [onUpload]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files)
      }
    },
    [handleFiles]
  )

  const handleClose = () => {
    setItems([])
    onOpenChange(false)
  }

  return (
    <Dialog onOpenChange={handleClose} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Files</DialogTitle>
          <DialogDescription>
            Files will be automatically categorized by AI and placed in the
            appropriate folder.
          </DialogDescription>
        </DialogHeader>

        {/* Drop Zone */}
        <div
          className={cn(
            'flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 transition-colors',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          )}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDrop={handleDrop}
        >
          <UploadIcon
            className={cn(
              'size-8',
              isDragging ? 'text-primary' : 'text-muted-foreground'
            )}
          />
          <div className="text-center">
            <p className="text-sm font-medium">
              Drag & drop files here, or{' '}
              <button
                className="text-primary underline underline-offset-2"
                onClick={() => fileInputRef.current?.click()}
              >
                browse
              </button>
            </p>
            <p className="text-xs text-muted-foreground">
              PDF, DOCX, images, spreadsheets, and more
            </p>
          </div>
          <input
            className="hidden"
            multiple
            onChange={(e) => {
              if (e.target.files) handleFiles(e.target.files)
              e.target.value = ''
            }}
            ref={fileInputRef}
            type="file"
          />
        </div>

        {/* Upload Items */}
        {items.length > 0 && (
          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {items.map((item, i) => (
              <div
                className="flex items-start gap-3 rounded-md border p-3"
                key={`${item.file.name}-${i}`}
              >
                <FileIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {item.file.name}
                  </p>

                  {item.status === 'uploading' && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress className="h-1.5" value={item.progress} />
                      <span className="text-xs text-muted-foreground">
                        Uploading...
                      </span>
                    </div>
                  )}

                  {item.status === 'categorizing' && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-primary">
                      <SparklesIcon className="size-3 animate-pulse" />
                      AI categorizing...
                    </div>
                  )}

                  {item.status === 'done' && item.result?.categorization && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                        <CheckCircle2Icon className="size-3" />
                        Categorized
                      </div>
                      <div className="rounded bg-muted px-2 py-1 text-xs">
                        <span className="text-muted-foreground">
                          Category:{' '}
                        </span>
                        <span className="font-medium">
                          {item.result.categorization.category}
                        </span>
                        <br />
                        <span className="text-muted-foreground">Folder: </span>
                        <span className="font-medium">
                          {item.result.categorization.suggestedFolder}
                        </span>
                      </div>
                    </div>
                  )}

                  {item.status === 'done' && !item.result?.categorization && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-600">
                      <CheckCircle2Icon className="size-3" />
                      Uploaded to current folder
                    </div>
                  )}

                  {item.status === 'error' && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-destructive">
                      <XCircleIcon className="size-3" />
                      {item.error}
                    </div>
                  )}

                  {item.status === 'pending' && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2Icon className="size-3 animate-spin" />
                      Waiting...
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <DialogClose
            onClick={handleClose}
            render={<Button size="sm" variant="outline" />}
          >
            {items.every((i) => i.status === 'done' || i.status === 'error')
              ? 'Done'
              : 'Close'}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}
