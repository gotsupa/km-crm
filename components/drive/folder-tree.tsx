'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
} from 'lucide-react'
import { useState } from 'react'

import type { DriveFile } from '@/hooks/use-drive'

import { apiClient } from '@/lib/axios'
import { cn } from '@/lib/utils'

interface FolderTreeProps {
  className?: string
  currentFolderId?: string
  onNavigate: (folderId?: string) => void
}

interface TreeNode {
  children: TreeNode[]
  file: DriveFile
  isExpanded: boolean
  isLoading: boolean
}

export function FolderTree({
  className,
  currentFolderId,
  onNavigate,
}: FolderTreeProps) {
  const [expandedState, setExpandedState] = useState<
    Record<
      string,
      { children: TreeNode[]; isExpanded: boolean; isLoading: boolean }
    >
  >({})


  const { data: rootFolders = [], isLoading } = useQuery({
    queryFn: () => fetchFolders(),
    queryKey: ['drive-folders', 'root'],
    select: (folders) =>
      folders.map((f) => ({
        children: expandedState[f.id]?.children || [],
        file: f,
        isExpanded: expandedState[f.id]?.isExpanded || false,
        isLoading: expandedState[f.id]?.isLoading || false,
      })),
  })

  const toggleExpand = async (node: TreeNode) => {
    if (expandedState[node.file.id]?.isExpanded) {
      setExpandedState((prev) => ({
        ...prev,
        [node.file.id]: { ...prev[node.file.id], isExpanded: false },
      }))
      return
    }

    setExpandedState((prev) => ({
      ...prev,
      [node.file.id]: {
        children: prev[node.file.id]?.children || [],
        isExpanded: false,
        isLoading: true,
      },
    }))

    const children = await fetchFolders(node.file.id)
    setExpandedState((prev) => ({
      ...prev,
      [node.file.id]: {
        children: children.map((f) => ({
          children: prev[f.id]?.children || [],
          file: f,
          isExpanded: prev[f.id]?.isExpanded || false,
          isLoading: false,
        })),
        isExpanded: true,
        isLoading: false,
      },
    }))
  }

  const renderNode = (node: TreeNode, depth: number) => {
    const isActive = node.file.id === currentFolderId
    const state = expandedState[node.file.id]
    const isExpanded = state?.isExpanded || false
    const nodeChildren = state?.children || []
    const nodeIsLoading = state?.isLoading || false

    return (
      <div key={node.file.id}>
        <div
          className={cn(
            'group flex w-full cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-sm transition-colors hover:bg-muted',
            isActive && 'bg-accent text-accent-foreground font-medium'
          )}
          onClick={() => onNavigate(node.file.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onNavigate(node.file.id)
            }
          }}
          role="button"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          tabIndex={0}
        >
          <button
            className="flex size-4 shrink-0 items-center justify-center"
            onClick={(e) => {
              e.stopPropagation()
              toggleExpand(node)
            }}
          >
            {isExpanded ? (
              <ChevronDownIcon className="size-3.5 text-muted-foreground" />
            ) : (
              <ChevronRightIcon className="size-3.5 text-muted-foreground" />
            )}
          </button>
          {isExpanded ? (
            <FolderOpenIcon className="size-4 shrink-0 text-blue-500" />
          ) : (
            <FolderIcon className="size-4 shrink-0 text-blue-500" />
          )}
          <span className="truncate">{node.file.name}</span>
        </div>

        {isExpanded && (
          <div>
            {nodeIsLoading ? (
              <div
                className="px-2 py-1 text-xs text-muted-foreground"
                style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}
              >
                Loading...
              </div>
            ) : nodeChildren.length === 0 ? (
              <div
                className="px-2 py-1 text-xs text-muted-foreground italic"
                style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}
              >
                Empty
              </div>
            ) : (
              nodeChildren.map((child) => renderNode(child, depth + 1))
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-0.5 p-2', className)}>
      <button
        className={cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-muted',
          !currentFolderId && 'bg-accent text-accent-foreground'
        )}
        onClick={() => onNavigate(undefined)}
      >
        <FolderIcon className="size-4 text-blue-500" />
        My Drive
      </button>

      {isLoading ? (
        <div className="px-4 py-2 text-xs text-muted-foreground">
          Loading folders...
        </div>
      ) : (
        rootFolders.map((node) => renderNode(node, 1))
      )}
    </div>
  )
}

async function fetchFolders(parentId?: string): Promise<DriveFile[]> {
  const params = new URLSearchParams()
  if (parentId) params.set('folderId', parentId)
  const { data } = await apiClient.get(`/api/drive?${params}`)
  return (data.files as DriveFile[]).filter((f) => f.isFolder)
}
