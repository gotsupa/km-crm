import { NextRequest, NextResponse } from 'next/server'

import {
  createFolder,
  deleteFile,
  getFolderPath,
  listFiles,
  moveFile,
  renameFile,
} from '@/lib/google-drive'
import { getSession } from '@/lib/session'
import { removeDocument, removeDocuments } from '@/lib/vector-store'

export async function DELETE(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { fileId, isFolder } = body

    if (!fileId) {
      return NextResponse.json(
        { error: 'File ID is required' },
        { status: 400 }
      )
    }

    // If deleting a folder, collect all file IDs inside it first
    // (must happen before the folder is trashed in Drive)
    let childFileIds: string[] = []
    if (isFolder) {
      childFileIds = await collectFileIdsInFolder(fileId)
    }

    await deleteFile(fileId)

    // Remove from vector store (non-blocking)
    if (isFolder && childFileIds.length > 0) {
      removeDocuments(childFileIds).catch(console.error)
    } else {
      removeDocument(fileId).catch(console.error)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete file error:', error)
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const folderId = searchParams.get('folderId') || undefined
  const action = searchParams.get('action')

  try {
    if (action === 'path' && folderId) {
      const path = await getFolderPath(folderId)
      return NextResponse.json({ path })
    }

    const files = await listFiles(folderId)
    return NextResponse.json({ files })
  } catch (error) {
    console.error('Drive list error:', error)
    return NextResponse.json({ error: 'Failed to list files' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { fileId, newName, newParentId } = body

    if (!fileId) {
      return NextResponse.json(
        { error: 'File ID is required' },
        { status: 400 }
      )
    }

    let file
    if (newName) {
      file = await renameFile(fileId, newName)
    } else if (newParentId) {
      file = await moveFile(fileId, newParentId)
    } else {
      return NextResponse.json(
        { error: 'newName or newParentId required' },
        { status: 400 }
      )
    }

    return NextResponse.json({ file })
  } catch (error) {
    console.error('Update file error:', error)
    return NextResponse.json(
      { error: 'Failed to update file' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { name, parentId } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Folder name is required' },
        { status: 400 }
      )
    }

    const folder = await createFolder(name, parentId)
    return NextResponse.json({ folder })
  } catch (error) {
    console.error('Create folder error:', error)
    return NextResponse.json(
      { error: 'Failed to create folder' },
      { status: 500 }
    )
  }
}

// Recursively collect all file IDs inside a folder
async function collectFileIdsInFolder(folderId: string): Promise<string[]> {
  const files = await listFiles(folderId)
  const ids: string[] = []

  for (const file of files) {
    if (file.isFolder) {
      // Recurse into subfolders
      const childIds = await collectFileIdsInFolder(file.id)
      ids.push(...childIds)
    } else {
      ids.push(file.id)
    }
  }

  return ids
}
