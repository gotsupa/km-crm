import { NextRequest, NextResponse } from 'next/server'

import { categorizeFile } from '@/lib/ai-categorize'
import { getFileContent, listFiles } from '@/lib/google-drive'
import { getSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { fileId, fileName } = body

    if (!fileId || !fileName) {
      return NextResponse.json(
        { error: 'fileId and fileName are required' },
        { status: 400 }
      )
    }

    // Get file content for analysis
    let contentExtract = ''
    try {
      contentExtract = await getFileContent(fileId)
    } catch {
      // File might not be text-readable
    }

    // Get existing folders
    const rootFiles = await listFiles()
    const existingFolders = rootFiles
      .filter((f) => f.isFolder)
      .map((f) => f.name)

    const result = await categorizeFile(
      fileName,
      contentExtract,
      existingFolders
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error('Categorize error:', error)
    return NextResponse.json(
      { error: 'Failed to categorize file' },
      { status: 500 }
    )
  }
}
