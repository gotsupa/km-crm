import { google } from 'googleapis'
import { NextRequest, NextResponse } from 'next/server'

import { getAuthenticatedClient, getTokensFromCode } from '@/lib/google-auth'
import { createSession } from '@/lib/session'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(
      new URL('/drive?error=auth_denied', request.url)
    )
  }

  if (!code) {
    return NextResponse.redirect(new URL('/drive?error=no_code', request.url))
  }

  try {
    const tokens = await getTokensFromCode(code)

    // Get user info
    const oauth2Client = await getAuthenticatedClient(
      tokens.access_token!,
      tokens.refresh_token || undefined
    )
    const oauth2 = google.oauth2({ auth: oauth2Client, version: 'v2' })
    const { data: userInfo } = await oauth2.userinfo.get()

    await createSession({
      accessToken: tokens.access_token!,
      email: userInfo.email || undefined,
      name: userInfo.name || undefined,
      picture: userInfo.picture || undefined,
      refreshToken: tokens.refresh_token || undefined,
    })

    return NextResponse.redirect(new URL('/drive', request.url))
  } catch (err) {
    console.error('OAuth callback error:', err)
    return NextResponse.redirect(
      new URL('/drive?error=auth_failed', request.url)
    )
  }
}
