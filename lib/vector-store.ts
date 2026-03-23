// import 'server-only'
'use server'
import { ChromaClient, EmbeddingFunction } from 'chromadb'

import { generateEmbeddings } from './embeddings'

const COLLECTION_NAME = 'drive-files'

// Custom embedding function using OpenRouter via our embeddings module
class OpenRouterEmbeddingFunction implements EmbeddingFunction {
  async generate(texts: string[]): Promise<number[][]> {
    return generateEmbeddings(texts)
  }
}

let client: ChromaClient | null = null

export interface DocumentMetadata {
  category?: string
  fileId: string
  fileName: string
  folderPath?: string
  indexedAt: string
  mimeType?: string
}

export interface SearchResult {
  category: string
  distance: number
  documentSnippet: string
  fileId: string
  fileName: string
  folderPath: string
  mimeType: string
  score: number
}

export async function addDocument(
  fileId: string,
  fileName: string,
  text: string,
  embedding: number[],
  metadata?: {
    category?: string
    folderPath?: string
    mimeType?: string
  }
) {
  const collection = await getCollection()

  await collection.upsert({
    documents: [text.slice(0, 5000)], // Store truncated text for display
    embeddings: [embedding],
    ids: [fileId],
    metadatas: [
      {
        category: metadata?.category || '',
        fileId,
        fileName,
        folderPath: metadata?.folderPath || '',
        indexedAt: new Date().toISOString(),
        mimeType: metadata?.mimeType || '',
      },
    ],
  })
}

export async function getDocumentCount(): Promise<number> {
  const collection = await getCollection()
  return collection.count()
}

export async function removeDocument(fileId: string) {
  try {
    const collection = await getCollection()
    await collection.delete({ ids: [fileId] })
  } catch (error) {
    console.error('Failed to remove document from vector store:', error)
  }
}

export async function removeDocuments(fileIds: string[]) {
  if (fileIds.length === 0) return
  try {
    const collection = await getCollection()
    await collection.delete({ ids: fileIds })
  } catch (error) {
    console.error('Failed to remove documents from vector store:', error)
  }
}

export async function removeDocumentsByFolder(folderPath: string) {
  try {
    const collection = await getCollection()
    // Find all documents whose folderPath starts with the deleted folder path
    const results = await collection.get({
      where: { folderPath: { $eq: folderPath } },
    })

    if (results.ids.length > 0) {
      await collection.delete({ ids: results.ids })
      console.log(
        `Removed ${results.ids.length} documents from vector store for folder: ${folderPath}`
      )
    }
  } catch (error) {
    console.error('Failed to remove folder documents from vector store:', error)
  }
}

export async function searchDocuments(
  queryEmbedding: number[],
  topK = 10
): Promise<SearchResult[]> {
  const collection = await getCollection()

  const results = await collection.query({
    include: ['metadatas', 'documents', 'distances'],
    nResults: topK,
    queryEmbeddings: [queryEmbedding],
  })

  if (!results.ids?.[0] || !results.metadatas?.[0] || !results.distances?.[0]) {
    return []
  }

  return results.ids[0].map((id, i) => {
    const meta = results.metadatas![0][i] as unknown as DocumentMetadata
    const distance = results.distances![0][i] ?? 0
    const document = results.documents?.[0]?.[i] || ''

    return {
      category: meta?.category || '',
      distance,
      documentSnippet: document.slice(0, 200),
      fileId: id,
      fileName: meta?.fileName || '',
      folderPath: meta?.folderPath || '',
      mimeType: meta?.mimeType || '',
      score: Math.max(0, 1 - distance), // Convert distance to similarity
    }
  })
}

function getClient() {
  if (!client) {
    const chromaUrl = process.env.CHROMA_URL || 'http://localhost:8000'
    const url = new URL(chromaUrl)
    client = new ChromaClient({
      host: url.hostname,
      port: parseInt(url.port) || (url.protocol === 'https:' ? 443 : 8000),
      ssl: url.protocol === 'https:',
    })
  }
  return client
}

async function getCollection() {
  const chroma = getClient()
  return chroma.getOrCreateCollection({
    embeddingFunction: new OpenRouterEmbeddingFunction(),
    metadata: { 'hnsw:space': 'cosine' },
    name: COLLECTION_NAME,
  })
}
