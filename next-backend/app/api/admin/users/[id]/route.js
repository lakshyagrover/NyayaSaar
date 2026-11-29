import { NextResponse } from 'next/server'
import { requireAdmin } from '../../../../../lib/auth.js'
import { prisma } from '../../../../../lib/prisma.js'

export async function DELETE(request, { params }) {
  try {
    const admin = await requireAdmin(request)
    if (!admin) {
      return NextResponse.json({ message: 'Admin access required.' }, { status: 403 })
    }

    const { id } = params

    if (id === admin.id) {
      return NextResponse.json(
        { message: 'You cannot delete your own account from the admin page.' },
        { status: 400 },
      )
    }

    const target = await prisma.user.findUnique({ where: { id } })
    if (!target) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 })
    }

    // Deleting a user also removes their cases, summaries, citations and
    // hearings, because the schema cascades on delete.
    await prisma.user.delete({ where: { id } })

    return NextResponse.json({ message: `Account "${target.email}" deleted.` })
  } catch (error) {
    console.error('[DELETE /api/admin/users/[id]]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
