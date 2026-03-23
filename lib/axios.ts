import axios from 'axios'

/**
 * Server-side axios instance for OpenRouter API calls.
 * Pre-configured with base URL, authorization, and common headers.
 */
export const openRouterClient = axios.create({
  baseURL: 'https://openrouter.ai/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to inject dynamic env-based headers
openRouterClient.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${process.env.OPENROUTER_API_KEY}`
  config.headers['HTTP-Referer'] =
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  config.headers['X-Title'] = 'KM-CRM Drive Manager'
  return config
})

/**
 * Client-side axios instance for internal Next.js API routes.
 * Pre-configured with base URL and JSON content type.
 */
export const apiClient = axios.create({
  baseURL: '/',
  headers: {
    'Content-Type': 'application/json',
  },
})
