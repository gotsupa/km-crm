// import 'server-only'
'use server'
import { drive_v3, google } from 'googleapis'

import { getAuthenticatedClient } from '@/lib/google-auth'
import { getSession } from '@/lib/session'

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

export async function createFolder(
  name: string,
  parentId?: string
): Promise<DriveFile> {
  const drive = await getDriveClient()
  const res = await drive.files.create({
    fields: 'id, name, mimeType, parents, createdTime, modifiedTime',
    requestBody: {
      mimeType: 'application/vnd.google-apps.folder',
      name,
      parents: parentId ? [parentId] : undefined,
    },
  })

  return mapFile(res.data)
}

export async function deleteFile(fileId: string): Promise<void> {
  const drive = await getDriveClient()
  await drive.files.update({
    fileId,
    requestBody: { trashed: true },
  })
}

export async function ensureFolderPath(folderPath: string): Promise<string> {
  const drive = await getDriveClient()
  const parts = folderPath.split('/').filter(Boolean)
  let currentParentId = 'root'

  for (const part of parts) {
    const query = `name = '${part}' and '${currentParentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
    const res = await drive.files.list({
      fields: 'files(id, name)',
      pageSize: 1,
      q: query,
    })

    if (res.data.files && res.data.files.length > 0) {
      currentParentId = res.data.files[0].id!
    } else {
      const newFolder = await drive.files.create({
        fields: 'id',
        requestBody: {
          mimeType: 'application/vnd.google-apps.folder',
          name: part,
          parents: [currentParentId],
        },
      })
      currentParentId = newFolder.data.id!
    }
  }

  return currentParentId
}

export async function getFileContent(fileId: string): Promise<string> {
  const drive = await getDriveClient()
  const res = await drive.files.get(
    { alt: 'media', fileId },
    { responseType: 'text' }
  )
  const content = typeof res.data === 'string' ? res.data : ''
  return content.slice(0, 3000) // Limit for AI analysis
}

export async function getFolderPath(
  folderId: string
): Promise<{ id: string; name: string }[]> {
  const drive = await getDriveClient()
  const path: { id: string; name: string }[] = []
  let currentId: string | undefined = folderId

  while (currentId && currentId !== 'root') {
    const fileResponse: { data: drive_v3.Schema$File } = await drive.files.get({
      fields: 'id, name, parents',
      fileId: currentId,
    })

    path.unshift({
      id: fileResponse.data.id || '',
      name: fileResponse.data.name || '',
    })

    currentId = fileResponse.data.parents?.[0]
  }

  return path
}

export async function listFiles(folderId?: string): Promise<DriveFile[]> {
  const drive = await getDriveClient()
  const query = folderId
    ? `'${folderId}' in parents and trashed = false`
    : `'root' in parents and trashed = false`

  const res = await drive.files.list({
    fields:
      'files(id, name, mimeType, parents, size, createdTime, modifiedTime, webViewLink, iconLink, thumbnailLink)',
    orderBy: 'folder, name',
    pageSize: 100,
    q: query,
  })

  return (res.data.files || []).map(mapFile)
}

export async function moveFile(
  fileId: string,
  newParentId: string
): Promise<DriveFile> {
  const drive = await getDriveClient()

  // Get current parents
  const file = await drive.files.get({
    fields: 'parents',
    fileId,
  })

  const previousParents = (file.data.parents || []).join(',')

  const res = await drive.files.update({
    addParents: newParentId,
    fields:
      'id, name, mimeType, parents, size, createdTime, modifiedTime, webViewLink',
    fileId,
    removeParents: previousParents,
  })

  return mapFile(res.data)
}

export async function renameFile(
  fileId: string,
  newName: string
): Promise<DriveFile> {
  const drive = await getDriveClient()
  const res = await drive.files.update({
    fields:
      'id, name, mimeType, parents, size, createdTime, modifiedTime, webViewLink',
    fileId,
    requestBody: { name: newName },
  })

  return mapFile(res.data)
}

export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  folderId?: string
): Promise<DriveFile> {
  const drive = await getDriveClient()
  const { Readable } = await import('stream')

  const res = await drive.files.create({
    fields:
      'id, name, mimeType, parents, size, createdTime, modifiedTime, webViewLink',
    media: {
      body: Readable.from(fileBuffer),
      mimeType,
    },
    requestBody: {
      name: fileName,
      parents: folderId ? [folderId] : undefined,
    },
  })

  return mapFile(res.data)
}

async function getDriveClient(): Promise<drive_v3.Drive> {
  const session = await getSession()
  if (!session) {
    throw new Error('Not authenticated')
  }

  const auth = await getAuthenticatedClient(
    session.accessToken,
    session.refreshToken
  )
  return google.drive({ auth, version: 'v3' })
}

function mapFile(file: drive_v3.Schema$File): DriveFile {
  return {
    createdTime: file.createdTime || undefined,
    iconLink: file.iconLink || undefined,
    id: file.id || '',
    isFolder: file.mimeType === 'application/vnd.google-apps.folder',
    mimeType: file.mimeType || '',
    modifiedTime: file.modifiedTime || undefined,
    name: file.name || '',
    parents: file.parents || undefined,
    size: file.size || undefined,
    thumbnailLink: file.thumbnailLink || undefined,
    webViewLink: file.webViewLink || undefined,
  }
}
