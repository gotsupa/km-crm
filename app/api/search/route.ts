import { NextRequest, NextResponse } from 'next/server'

import { generateEmbedding } from '@/lib/embeddings'
import { getSession } from '@/lib/session'
import { searchDocuments } from '@/lib/vector-store'

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q')
  const limit = parseInt(searchParams.get('limit') || '10')

  if (!query || query.trim().length === 0) {
    return NextResponse.json(
      { error: 'Query parameter "q" is required' },
      { status: 400 }
    )
  }

  try {
    // Generate embedding for the search query
    const queryEmbedding = await generateEmbedding(query)

    // Search ChromaDB
    const results = await searchDocuments(queryEmbedding, limit)

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
