import { NextResponse } from 'next/server'
import { requireAdmin } from '../../../../lib/auth.js'
import { prisma } from '../../../../lib/prisma.js'

export async function GET(request) {
  try {
    const admin = await requireAdmin(request)
    if (!admin) {
      return NextResponse.json({ message: 'Admin access required.' }, { status: 403 })
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        _count: {
          select: { cases: true, hearings: true },
        },
      },
    })

    const [caseCount, summaryCount] = await Promise.all([
      prisma.case.count(),
      prisma.summary.count(),
    ])

    return NextResponse.json({
      users,
      totals: {
        users: users.length,
        pending: users.filter((u) => !u.emailVerified).length,
        cases: caseCount,
        summaries: summaryCount,
      },
    })
  } catch (error) {
    console.error('[GET /api/admin/users]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
