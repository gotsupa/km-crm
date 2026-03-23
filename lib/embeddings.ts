// import 'server-only'
'use server'

import { openRouterClient } from './axios'

const EMBEDDING_MODEL =
  process.env.OPENROUTER_EMBEDDING_MODEL || 'openai/text-embedding-3-small'

export async function generateEmbedding(text: string): Promise<number[]> {
  // Truncate to avoid token limits (~8000 chars ≈ ~2000 tokens)
  const truncated = text.slice(0, 8000)

  const { data } = await openRouterClient.post('/embeddings', {
    input: truncated,
    model: EMBEDDING_MODEL,
  })

  return data.data?.[0]?.embedding || []
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const truncated = texts.map((t) => t.slice(0, 8000))

  const { data } = await openRouterClient.post('/embeddings', {
    input: truncated,
    model: EMBEDDING_MODEL,
  })

  return data.data?.map((d: { embedding: number[] }) => d.embedding) || []
}
