'use client'

import { useCallback, useState } from 'react'

import { apiClient } from '@/lib/axios'

export interface CategorizeResult {
  category: string
  confidence: number
  reasoning: string
  suggestedFolder: string
}

export interface DriveFile {
  createdTime?: string
  iconLink?: string
  id: string
  isFolder: boolean
  mimeType: string
  modifiedTime?: string
  name: string
  parents?: string[]
  size?: string
  thumbnailLink?: string
  webViewLink?: string
}

export interface UploadResult {
  categorization: CategorizeResult | null
  file: DriveFile
}

export function useDrive() {
  const [files, setFiles] = useState<DriveFile[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const [currentFolderId, setCurrentFolderId] = useState<string | undefined>()
  const [folderPath, setFolderPath] = useState<{ id: string; name: string }[]>(
    []
  )

  const fetchFiles = useCallback(async (folderId?: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (folderId) params.set('folderId', folderId)

      const { data } = await apiClient.get(`/api/drive?${params}`)
      setFiles(data.files)
      setCurrentFolderId(folderId)

      // Fetch folder path for breadcrumbs
      if (folderId) {
        const { data: pathData } = await apiClient.get(
          `/api/drive?action=path&folderId=${folderId}`
        )
        setFolderPath(pathData.path)
      } else {
        setFolderPath([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const createFolder = useCallback(
    async (name: string) => {
      try {
        await apiClient.post('/api/drive', {
          name,
          parentId: currentFolderId,
        })

        await fetchFiles(currentFolderId)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [currentFolderId, fetchFiles]
  )

  const uploadFile = useCallback(
    async (
      file: File,
      skipCategorization = false
    ): Promise<null | UploadResult> => {
      try {
        const formData = new FormData()
        formData.append('file', file)
        // if (currentFolderId) formData.append('folderId', currentFolderId)
        if (skipCategorization) formData.append('skipCategorization', 'true')

        const { data } = await apiClient.post('/api/drive/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        await fetchFiles(currentFolderId)
        return data
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        return null
      }
    },
    [currentFolderId, fetchFiles]
  )

  const deleteFile = useCallback(
    async (fileId: string, isFolder = false) => {
      try {
        await apiClient.delete('/api/drive', {
          data: { fileId, isFolder },
        })

        await fetchFiles(currentFolderId)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [currentFolderId, fetchFiles]
  )

  const renameFile = useCallback(
    async (fileId: string, newName: string) => {
      try {
        await apiClient.patch('/api/drive', { fileId, newName })

        await fetchFiles(currentFolderId)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [currentFolderId, fetchFiles]
  )

  const navigateToFolder = useCallback(
    (folderId?: string) => {
      fetchFiles(folderId)
    },
    [fetchFiles]
  )

  const searchFiles = useCallback(async (query: string, limit = 10) => {
    try {
      const { data } = await apiClient.get(
        `/api/search?q=${encodeURIComponent(query)}&limit=${limit}`
      )
      return data.results || []
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return []
    }
  }, [])

  return {
    createFolder,
    currentFolderId,
    deleteFile,
    error,
    fetchFiles,
    files,
    folderPath,
    isLoading,
    navigateToFolder,
    renameFile,
    searchFiles,
    uploadFile,
  }
}
