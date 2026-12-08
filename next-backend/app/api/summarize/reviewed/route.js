import { NextResponse } from 'next/server'
import { verifyToken } from '../../../../lib/auth.js'
import { prisma } from '../../../../lib/prisma.js'

// Toggles the "Reviewed" flag on a case's AI summary, so users can mark
// which summaries they have checked against the judgment themselves.
export async function POST(request) {
  try {
    const user = await verifyToken(request)
    if (!user) return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })

    const { caseId } = await request.json().catch(() => ({}))
    if (!caseId) return NextResponse.json({ message: 'caseId is required.' }, { status: 400 })

    const caseRecord = await prisma.case.findFirst({
      where: { id: caseId, userId: user.id },
      include: { summary: true },
    })
    if (!caseRecord) return NextResponse.json({ message: 'Case not found.' }, { status: 404 })
    if (!caseRecord.summary) {
      return NextResponse.json({ message: 'No summary exists for this case yet.' }, { status: 400 })
    }

    const updated = await prisma.summary.update({
      where: { caseId },
      data: { reviewed: !caseRecord.summary.reviewed },
    })

    return NextResponse.json({ reviewed: updated.reviewed })
  } catch (error) {
    console.error('[POST /api/summarize/reviewed]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
