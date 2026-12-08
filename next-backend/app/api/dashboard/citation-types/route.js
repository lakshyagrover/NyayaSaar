import { NextResponse } from 'next/server'
import { verifyToken } from '../../../../lib/auth.js'
import { prisma } from '../../../../lib/prisma.js'

// Citation counts grouped by type across the user's own cases -- used by
// the Researcher dashboard's "Citations by Type" panel.
export async function GET(request) {
  try {
    const user = await verifyToken(request)
    if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })

    const groups = await prisma.citation.groupBy({
      by: ['type'],
      where: { case: { userId: user.id } },
      _count: { _all: true },
    })

    const types = groups
      .map((g) => ({ type: g.type || 'other', count: g._count._all }))
      .sort((a, b) => b.count - a.count)

    return NextResponse.json({ types })
  } catch (error) {
    console.error('[GET /api/dashboard/citation-types]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
