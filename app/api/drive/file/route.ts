import { google } from 'googleapis'
import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedClient } from '@/lib/google-auth'
import { getSession } from '@/lib/session'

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

    const res = await drive.files.get({
      fields: 'id, name, mimeType, parents',
      fileId,
    })

    return NextResponse.json(res.data)
  } catch (error) {
    console.error('Get file error:', error)
    return NextResponse.json(
      { error: 'Failed to get file info' },
      { status: 500 }
    )
  }
}
