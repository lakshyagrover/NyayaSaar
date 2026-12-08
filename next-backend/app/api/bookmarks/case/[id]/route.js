import { NextResponse } from 'next/server'
import { verifyToken } from '../../../../../lib/auth.js'
import { prisma } from '../../../../../lib/prisma.js'

// Toggles the bookmark star on one of the user's own cases.
export async function POST(request, { params }) {
  try {
    const user = await verifyToken(request)
    if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })

    const caseRecord = await prisma.case.findFirst({ where: { id: params.id, userId: user.id } })
    if (!caseRecord) return NextResponse.json({ message: 'Case not found.' }, { status: 404 })

    const updated = await prisma.case.update({
      where: { id: caseRecord.id },
      data: { bookmarked: !caseRecord.bookmarked },
    })

    return NextResponse.json({ bookmarked: updated.bookmarked })
  } catch (error) {
    console.error('[POST /api/bookmarks/case/[id]]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
