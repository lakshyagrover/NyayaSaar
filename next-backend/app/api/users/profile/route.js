import { NextResponse } from 'next/server'
import { verifyToken } from '../../../../lib/auth.js'
import { prisma } from '../../../../lib/prisma.js'
import { PROFILE_SELECT, ROLE_PROFILE_FIELDS } from '../../../../lib/roles.js'

export async function GET(request) {
  try {
    const tokenPayload = await verifyToken(request)
    if (!tokenPayload) {
      return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: tokenPayload.id },
      select: PROFILE_SELECT,
    })

    if (!user) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('[GET /api/users/profile]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(request) {
  try {
    const tokenPayload = await verifyToken(request)
    if (!tokenPayload) {
      return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })
    }

    const current = await prisma.user.findUnique({ where: { id: tokenPayload.id } })
    if (!current) {
      return NextResponse.json({ message: 'User not found.' }, { status: 404 })
    }

    const body = await request.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').toLowerCase().trim()

    if (!name || !email) {
      return NextResponse.json({ message: 'Name and email are required.' }, { status: 400 })
    }

    const data = { name, email }

    // Only the fields this user's role actually shows get saved -- an
    // Advocate's form can never overwrite a Judge-only field.
    const fields = ROLE_PROFILE_FIELDS[current.role] || ROLE_PROFILE_FIELDS.ADVOCATE
    for (const field of fields) {
      const raw = String(body[field] ?? '').trim()
      if (field === 'enrollmentYear') {
        data.enrollmentYear = raw ? Number(raw) : null
      } else {
        data[field] = raw || null
      }
    }

    if (email !== current.email) {
      const conflict = await prisma.user.findUnique({ where: { email } })
      if (conflict) {
        return NextResponse.json(
          { message: 'This email is already in use.' },
          { status: 409 },
        )
      }
    }

    const updated = await prisma.user.update({
      where: { id: current.id },
      data,
      select: PROFILE_SELECT,
    })

    return NextResponse.json({ message: 'Profile updated.', user: updated })
  } catch (error) {
    console.error('[PUT /api/users/profile]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
