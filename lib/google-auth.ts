// import 'server-only'
'use server'

import { google } from 'googleapis'

const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
]

export async function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  )
}

export async function getAuthenticatedClient(
  accessToken: string,
  refreshToken?: string
) {
  const oauth2Client = await createOAuth2Client()
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  })

  // If we have a refresh token, proactively refresh the access token
  // to avoid "invalid credentials" errors from expired tokens
  if (refreshToken) {
    try {
      const { credentials } = await oauth2Client.refreshAccessToken()
      oauth2Client.setCredentials(credentials)

      // Update session with new access token
      if (
        credentials.access_token &&
        credentials.access_token !== accessToken
      ) {
        const { createSession, getSession } = await import('./session')
        const session = await getSession()
        if (session) {
          await createSession({
            accessToken: credentials.access_token,
            email: session.email,
            name: session.name,
            picture: session.picture,
            refreshToken: credentials.refresh_token || refreshToken,
          })
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
      // Continue with existing credentials, they might still work
    }
  }

  return oauth2Client
}

export async function getAuthUrl() {
  const oauth2Client = await createOAuth2Client()
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  })
}

export async function getTokensFromCode(code: string) {
  const oauth2Client = await createOAuth2Client()
  const { tokens } = await oauth2Client.getToken(code)
  return tokens
}
