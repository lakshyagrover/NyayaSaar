import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '../../../../lib/prisma.js'
import { signToken, buildAuthCookie } from '../../../../lib/auth.js'
import { PROFILE_SELECT } from '../../../../lib/roles.js'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.toLowerCase().trim()

export async function POST(request) {
  try {
    const body = await request.json()
    const { email, password, token } = body

    if (!email || !password) {
      return NextResponse.json(
        { message: 'Please enter your email and password.' },
        { status: 400 },
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (!user) {
      return NextResponse.json(
        { message: 'This email is not registered. Please register first.', code: 'USER_NOT_FOUND' },
        { status: 401 },
      )
    }

    const passwordValid = await bcrypt.compare(password, user.password)
    if (!passwordValid) {
      return NextResponse.json(
        { message: 'Incorrect password.' },
        { status: 401 },
      )
    }

    if (!user.emailVerified) {
      // No token means they never opened the verification link.
      if (!token) {
        return NextResponse.json(
          { message: 'Please verify your email first. Check your inbox for the verification link.', code: 'EMAIL_NOT_VERIFIED' },
          { status: 403 },
        )
      }

      const record = await prisma.verificationToken.findUnique({ where: { token } })
      if (!record || record.expiresAt < new Date() || record.userId !== user.id) {
        return NextResponse.json(
          { message: 'This verification link is invalid or has expired. Please register again.' },
          { status: 400 },
        )
      }

      // The link proves they own the inbox, the correct password (checked
      // above) proves they set it -- both together activate the account.
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } })
      await prisma.verificationToken.deleteMany({ where: { userId: user.id } })
    }

    // Whoever registers with the email in ADMIN_EMAIL becomes an admin
    // the next time they log in. No manual database edit needed.
    if (ADMIN_EMAIL && user.email === ADMIN_EMAIL && user.role !== 'ADMIN') {
      await prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } })
    }

    const safeUser = await prisma.user.findUnique({ where: { id: user.id }, select: PROFILE_SELECT })
    const jwt = await signToken({ id: safeUser.id, email: safeUser.email, role: safeUser.role })

    const response = NextResponse.json(
      { message: 'Login successful.', user: safeUser, token: jwt },
      { status: 200 },
    )
    response.headers.set('Set-Cookie', buildAuthCookie(jwt))

    return response
  } catch (error) {
    console.error('[POST /api/auth/login]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
