import { NextResponse } from 'next/server'
import { verifyToken } from '../../../../../lib/auth.js'
import { prisma } from '../../../../../lib/prisma.js'

// Toggles the bookmark star on a single citation. Citations have no userId
// of their own, so ownership is checked through the case they belong to.
export async function POST(request, { params }) {
  try {
    const user = await verifyToken(request)
    if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })

    const citation = await prisma.citation.findFirst({
      where: { id: params.id, case: { userId: user.id } },
    })
    if (!citation) return NextResponse.json({ message: 'Citation not found.' }, { status: 404 })

    const updated = await prisma.citation.update({
      where: { id: citation.id },
      data: { bookmarked: !citation.bookmarked },
    })

    return NextResponse.json({ bookmarked: updated.bookmarked })
  } catch (error) {
    console.error('[POST /api/bookmarks/citation/[id]]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
