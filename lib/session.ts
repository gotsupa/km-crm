// import 'server-only'
'use server'
import { jwtVerify, SignJWT } from 'jose'
import { cookies } from 'next/headers'

const secretKey = process.env.SESSION_SECRET
const encodedKey = new TextEncoder().encode(secretKey)

const COOKIE_NAME = 'google_session'

export interface SessionPayload {
  accessToken: string
  email?: string
  expiresAt: number
  name?: string
  picture?: string
  refreshToken?: string
}

export async function createSession(data: Omit<SessionPayload, 'expiresAt'>) {
  // expire in 7 days
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000
  const session = await encrypt({ ...data, expiresAt })
  const cookieStore = await cookies()

  cookieStore.set(COOKIE_NAME, session, {
    expires: new Date(expiresAt),
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function decrypt(
  session: string | undefined = ''
): Promise<null | SessionPayload> {
  try {
    const { payload } = await jwtVerify(session, encodedKey, {
      algorithms: ['HS256'],
    })
    return payload as unknown as SessionPayload
  } catch {
    return null
  }
}

export async function deleteSession() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(encodedKey)
}

export async function getSession(): Promise<null | SessionPayload> {
  const cookieStore = await cookies()
  const session = cookieStore.get(COOKIE_NAME)?.value
  if (!session) return null
  return decrypt(session)
}
