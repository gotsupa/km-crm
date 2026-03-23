import { google } from 'googleapis'
import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedClient } from '@/lib/google-auth'
import { getSession } from '@/lib/session'

// Google Workspace MIME type export mappings
const EXPORT_MIME_TYPES: Record<string, string> = {
  'application/vnd.google-apps.document': 'application/pdf',
  'application/vnd.google-apps.drawing': 'image/png',
  'application/vnd.google-apps.presentation': 'application/pdf',
  'application/vnd.google-apps.spreadsheet': 'application/pdf',
}

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const fileId = request.nextUrl.searchParams.get('fileId')
  if (!fileId) {
    return NextResponse.json({ error: 'fileId is required' }, { status: 400 })
  }

  try {
    const auth = await getAuthenticatedClient(
      session.accessToken,
      session.refreshToken
    )
    const drive = google.drive({ auth, version: 'v3' })

    // Get file metadata first
    const metaRes = await drive.files.get({
      fields: 'id, name, mimeType, size',
      fileId,
    })

    const mimeType = metaRes.data.mimeType || ''
    const exportMime = EXPORT_MIME_TYPES[mimeType]

    let data: ArrayBuffer
    let contentType: string

    if (exportMime) {
      // Google Workspace files need to be exported
      const res = await drive.files.export(
        { fileId, mimeType: exportMime },
        { responseType: 'arraybuffer' }
      )
      data = res.data as ArrayBuffer
      contentType = exportMime
    } else {
      // Regular files: download directly
      const res = await drive.files.get(
        { alt: 'media', fileId },
        { responseType: 'arraybuffer' }
      )
      data = res.data as ArrayBuffer
      contentType = mimeType
    }

    // Encode filename for Content-Disposition (RFC 5987 for non-ASCII names)
    const safeFilename = (metaRes.data.name || 'file').replace(
      /[^\x20-\x7E]/g,
      '_'
    )
    const encodedFilename = encodeURIComponent(metaRes.data.name || 'file')

    return new NextResponse(data, {
      headers: {
        'Cache-Control': 'private, max-age=300',
        'Content-Disposition': `inline; filename="${safeFilename}"; filename*=UTF-8''${encodedFilename}`,
        'Content-Type': contentType,
      },
    })
  } catch (error) {
    console.error('File preview error:', error)
    return NextResponse.json(
      { error: 'Failed to get file preview' },
      { status: 500 }
    )
  }
}
