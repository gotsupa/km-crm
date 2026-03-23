'use client'

import {
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  Loader2Icon,
  SearchIcon,
  SparklesIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { apiClient } from '@/lib/axios'
import { cn } from '@/lib/utils'

interface SearchDialogProps {
  onOpenChange: (open: boolean) => void
  onSelectFile: (fileId: string, folderPath?: string) => void
  open: boolean
}

interface SearchResult {
  category: string
  distance: number
  documentSnippet: string
  fileId: string
  fileName: string
  folderPath: string
  mimeType: string
  score: number
}

export function SearchDialog({
  onOpenChange,
  onSelectFile,
  open,
}: SearchDialogProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([])
      setHasSearched(false)
      return
    }

    setIsLoading(true)
    setHasSearched(true)

    try {
      const { data } = await apiClient.get(
        `/api/search?q=${encodeURIComponent(q)}&limit=10`
      )
      setResults(data.results || [])
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const handleInputChange = useCallback(
    (value: string) => {
      setQuery(value)

      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }

      debounceRef.current = setTimeout(() => {
        search(value)
      }, 400)
    },
    [search]
  )

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100)
    } else {
      setQuery('')
      setResults([])
      setHasSearched(false)
    }
  }, [open])

  // Keyboard shortcut: ⌘K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onOpenChange])

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Search files</DialogTitle>
          <DialogDescription>
            Search through your Drive files using natural language
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <Input
            className="border-0 p-0 shadow-none focus-visible:ring-0"
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search files with AI..."
            ref={inputRef}
            value={query}
          />
          {isLoading && (
            <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" />
          )}
          <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
            ⌘K
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto">
          {!hasSearched && !isLoading && (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-muted-foreground">
              <SparklesIcon className="size-6 opacity-40" />
              <p className="text-sm">
                Type a query to search your files semantically
              </p>
              <p className="text-xs">
                Powered by AI — finds files by meaning, not just name
              </p>
            </div>
          )}

          {hasSearched && !isLoading && results.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No matching files found
            </div>
          )}

          {results.map((result) => (
            <button
              className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
              key={result.fileId}
              onClick={() => {
                onSelectFile(result.fileId, result.folderPath)
                onOpenChange(false)
              }}
            >
              <div className="mt-0.5">{getResultIcon(result.mimeType)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">
                    {result.fileName}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 text-xs font-medium',
                      scoreColor(result.score)
                    )}
                  >
                    {scoreToPercent(result.score)}%
                  </span>
                </div>
                {result.folderPath && (
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <FolderIcon className="size-3" />
                    <span className="truncate">{result.folderPath}</span>
                  </div>
                )}
                {result.documentSnippet && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {result.documentSnippet}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function getResultIcon(mimeType: string) {
  if (mimeType.startsWith('image/'))
    return <ImageIcon className="size-4 text-green-500" />
  if (mimeType.includes('spreadsheet') || mimeType.includes('csv'))
    return <FileSpreadsheetIcon className="size-4 text-emerald-600" />
  if (
    mimeType.includes('pdf') ||
    mimeType.includes('document') ||
    mimeType.includes('text')
  )
    return <FileTextIcon className="size-4 text-red-500" />
  return <FileIcon className="size-4 text-muted-foreground" />
}

function scoreColor(score: number) {
  if (score >= 0.8) return 'text-emerald-600'
  if (score >= 0.5) return 'text-yellow-600'
  return 'text-muted-foreground'
}

function scoreToPercent(score: number) {
  return Math.round(score * 100)
}
