'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
  CloudIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  UserIcon,
} from 'lucide-react'
import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'

import { BreadcrumbNav } from '@/components/drive/breadcrumb-nav'
import { FileGrid } from '@/components/drive/file-grid'
import { FilePreviewDialog } from '@/components/drive/file-preview-dialog'
import { FileUploadDialog } from '@/components/drive/file-upload-dialog'
import { FolderTree } from '@/components/drive/folder-tree'
import { SearchDialog } from '@/components/drive/search-dialog'
import {
  type StorageSource,
  StorageToggle,
} from '@/components/drive/storage-toggle'
import { Toolbar, type ViewMode } from '@/components/drive/toolbar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/use-auth'
import { type DriveFile, useDrive } from '@/hooks/use-drive'
import { apiClient } from '@/lib/axios'
import { cn } from '@/lib/utils'

export function FileManager() {
  const {
    isAuthenticated,
    isLoading: authLoading,
    login,
    logout,
    user,
  } = useAuth()
  const {
    createFolder,
    currentFolderId,
    deleteFile,
    fetchFiles,
    files,
    folderPath,
    isLoading: driveLoading,
    navigateToFolder,
    renameFile,
    uploadFile,
  } = useDrive()

  const [storageSource, setStorageSource] =
    useState<StorageSource>('google-drive')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<null | {
    id: string
    name: string
  }>(null)
  const [renameName, setRenameName] = useState('')
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const queryClient = useQueryClient()

  // Load files on auth
  useEffect(() => {
    if (isAuthenticated) {
      fetchFiles()
    }
  }, [isAuthenticated, fetchFiles])

  const handleCreateFolder = useCallback(async () => {
    if (!newFolderName.trim()) return
    await createFolder(newFolderName.trim())
    setNewFolderName('')
    setNewFolderOpen(false)
  }, [newFolderName, createFolder])

  const handleRename = useCallback(async () => {
    if (!renameTarget || !renameName.trim()) return
    await renameFile(renameTarget.id, renameName.trim())
    setRenameTarget(null)
    setRenameName('')
    setRenameOpen(false)
  }, [renameTarget, renameName, renameFile])

  const openRename = useCallback((fileId: string, currentName: string) => {
    setRenameTarget({ id: fileId, name: currentName })
    setRenameName(currentName)
    setRenameOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (fileId: string, isFolder?: boolean) => {
      await deleteFile(fileId, isFolder)
      queryClient.invalidateQueries({ queryKey: ['drive-folders'] })
    },
    [deleteFile, queryClient]
  )

  const filteredFiles = searchQuery
    ? files.filter((f) =>
        f.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : files

  // Auth loading state
  if (authLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2Icon className="size-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
            <CloudIcon className="size-8 text-white" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Connect Google Drive
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Sign in with your Google account to manage files, upload documents,
            and let AI organize them automatically.
          </p>
        </div>
        <Button className="gap-2" onClick={login} size="lg">
          <LogInIcon className="size-4" />
          Sign in with Google
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <StorageToggle onChange={setStorageSource} value={storageSource} />
        </div>
        <div className="flex items-center gap-2">
          {user && (
            <div className="flex items-center gap-2 text-sm">
              {user.picture ? (
                <Image
                  alt={user.name}
                  className="rounded-full"
                  height={24}
                  src={user.picture}
                  width={24}
                />
              ) : (
                <UserIcon className="size-4" />
              )}
              <span className="hidden text-muted-foreground sm:inline">
                {user.email}
              </span>
            </div>
          )}
          <Button onClick={logout} size="icon-sm" variant="ghost">
            <LogOutIcon className="size-4" />
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="border-b px-4 py-2">
        <Toolbar
          onNewFolder={() => setNewFolderOpen(true)}
          onSearchChange={setSearchQuery}
          onSearchOpen={() => setSearchOpen(true)}
          onUpload={() => setUploadOpen(true)}
          onViewModeChange={setViewMode}
          searchQuery={searchQuery}
          viewMode={viewMode}
        />
      </div>

      {/* Breadcrumbs */}
      <div className="border-b px-4 py-1.5">
        <BreadcrumbNav onNavigate={navigateToFolder} path={folderPath} />
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Folder Tree */}
        <div className="hidden w-56 shrink-0 overflow-y-auto border-r lg:block">
          <FolderTree
            currentFolderId={currentFolderId}
            onNavigate={navigateToFolder}
          />
        </div>

        {/* File Area */}
        <div className="flex-1 overflow-y-auto p-4">
          {driveLoading ? (
            <div
              className={cn(
                viewMode === 'grid'
                  ? 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                  : 'flex flex-col gap-1'
              )}
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton
                  className={
                    viewMode === 'grid' ? 'h-24 rounded-lg' : 'h-10 rounded-md'
                  }
                  key={i}
                />
              ))}
            </div>
          ) : (
            <FileGrid
              files={filteredFiles}
              onDelete={handleDelete}
              onNavigate={navigateToFolder}
              onPreview={(file) => {
                setPreviewFile(file)
                setPreviewOpen(true)
              }}
              onRename={openRename}
              viewMode={viewMode}
            />
          )}
        </div>
      </div>

      {/* File Preview Dialog */}
      <FilePreviewDialog
        file={previewFile}
        onOpenChange={setPreviewOpen}
        open={previewOpen}
      />

      {/* Upload Dialog */}
      <FileUploadDialog
        onOpenChange={setUploadOpen}
        onUpload={uploadFile}
        open={uploadOpen}
      />

      {/* Search Dialog */}
      <SearchDialog
        onOpenChange={setSearchOpen}
        onSelectFile={async (fileId) => {
          try {
            // Get the file info to find its parent folder
            const { data } = await apiClient.get(
              `/api/drive/file?fileId=${fileId}`
            )
            const parentId = data.parents?.[0]
            // Navigate to the parent folder (or root if no parent)
            navigateToFolder(parentId === 'root' ? undefined : parentId)
          } catch {
            // Fallback: navigate to root
            navigateToFolder(undefined)
          }
        }}
        open={searchOpen}
      />

      {/* New Folder Dialog */}
      <Dialog onOpenChange={setNewFolderOpen} open={newFolderOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New Folder</DialogTitle>
            <DialogDescription>
              Create a new folder in the current directory.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            placeholder="Folder name"
            value={newFolderName}
          />
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setNewFolderOpen(false)}
              size="sm"
              variant="outline"
            >
              Cancel
            </Button>
            <Button onClick={handleCreateFolder} size="sm">
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog onOpenChange={setRenameOpen} open={renameOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
            <DialogDescription>
              Enter a new name for &quot;{renameTarget?.name}&quot;.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            onChange={(e) => setRenameName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            placeholder="New name"
            value={renameName}
          />
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setRenameOpen(false)}
              size="sm"
              variant="outline"
            >
              Cancel
            </Button>
            <Button onClick={handleRename} size="sm">
              Rename
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
