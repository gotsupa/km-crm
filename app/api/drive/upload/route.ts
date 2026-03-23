import { NextRequest, NextResponse } from 'next/server'

import { categorizeFile } from '@/lib/ai-categorize'
import { generateEmbedding } from '@/lib/embeddings'
import { ensureFolderPath, listFiles, uploadFile } from '@/lib/google-drive'
import { getSession } from '@/lib/session'
import { addDocument } from '@/lib/vector-store'

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const targetFolderId = formData.get('folderId') as null | string
    const skipCategorization = formData.get('skipCategorization') === 'true'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const fileName = file.name
    const mimeType = file.type || 'application/octet-stream'

    // If user specified a folder or skipped categorization, upload directly
    if (targetFolderId || skipCategorization) {
      const uploaded = await uploadFile(
        buffer,
        fileName,
        mimeType,
        targetFolderId || undefined
      )

      // Index in vector store (non-blocking)
      indexFile(uploaded.id, fileName, mimeType, buffer).catch(console.error)

      return NextResponse.json({
        categorization: null,
        file: uploaded,
      })
    }

    // Extract text content for AI analysis
    let contentExtract = ''
    if (mimeType.startsWith('text/') || mimeType === 'application/json') {
      contentExtract = buffer.toString('utf-8').slice(0, 2000)
    }

    // Get existing folder structure for context
    const rootFiles = await listFiles()
    const existingFolders = rootFiles
      .filter((f) => f.isFolder)
      .map((f) => f.name)

    // AI categorization
    const categorization = await categorizeFile(
      fileName,
      contentExtract,
      existingFolders
    )

    // Create folder path and upload
    const folderId = await ensureFolderPath(categorization.suggestedFolder)
    const uploaded = await uploadFile(buffer, fileName, mimeType, folderId)

    // Index in vector store (non-blocking)
    indexFile(
      uploaded.id,
      fileName,
      mimeType,
      buffer,
      categorization.category,
      categorization.suggestedFolder
    ).catch(console.error)

    return NextResponse.json({
      categorization,
      file: uploaded,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}

async function indexFile(
  fileId: string,
  fileName: string,
  mimeType: string,
  buffer: Buffer,
  category?: string,
  folderPath?: string
) {
  // Extract text for embedding
  let text = fileName
  if (mimeType.startsWith('text/') || mimeType === 'application/json') {
    text = `${fileName}\n${buffer.toString('utf-8').slice(0, 5000)}`
  }

  const embedding = await generateEmbedding(text)
  await addDocument(fileId, fileName, text, embedding, {
    category,
    folderPath,
    mimeType,
  })
}
