import { NextResponse } from 'next/server'

import { deleteSession, getSession } from '@/lib/session'

export async function DELETE() {
  await deleteSession()
  return NextResponse.json({ success: true })
}

export async function GET() {
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      email: session.email,
      name: session.name,
      picture: session.picture,
    },
  })
}
