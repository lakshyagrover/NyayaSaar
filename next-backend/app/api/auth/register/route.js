import { NextResponse } from 'next/server'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { prisma } from '../../../../lib/prisma.js'
import { ROLES } from '../../../../lib/roles.js'
import { sendVerificationEmail } from '../../../../lib/email.js'

const VERIFICATION_TOKEN_TTL = 60 * 60 * 1000 // 1 hour

// The verification link points at the React frontend's login page, not this
// API -- FRONTEND_URL is already set for CORS, so the same value is reused.
function frontendUrl() {
  return (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '')
}

async function sendNewVerificationToken(user) {
  // Clear any earlier unused tokens so an old email link stops working
  // once a fresh one has been sent.
  await prisma.verificationToken.deleteMany({ where: { userId: user.id } })

  const token = crypto.randomBytes(32).toString('hex')
  await prisma.verificationToken.create({
    data: { token, userId: user.id, expiresAt: new Date(Date.now() + VERIFICATION_TOKEN_TTL) },
  })

  const link = `${frontendUrl()}/login?token=${token}&email=${encodeURIComponent(user.email)}`
  await sendVerificationEmail({ to: user.email, name: user.name, link })
}

export async function POST(request) {
  try {
    const body = await request.json()
    const { name, email, password, role } = body

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Name, email and password are required.' },
        { status: 400 },
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: 'Password must be at least 8 characters.' },
        { status: 400 },
      )
    }

    const normalizedEmail = email.toLowerCase().trim()
    let assignedRole = ROLES.includes(role) ? role : 'ADVOCATE'

    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim()
    if (adminEmail && normalizedEmail === adminEmail) assignedRole = 'ADMIN'

    const hashedPassword = await bcrypt.hash(password, 12)

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      // A never-verified account from an earlier, abandoned registration is
      // not a real account yet -- let them register again and resend a link.
      if (!existing.emailVerified) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { name: name.trim(), password: hashedPassword, role: assignedRole },
        })
        await sendNewVerificationToken(existing)
        return NextResponse.json({
          ok: true,
          message: `We sent a verification link to ${normalizedEmail}. Open it and sign in with the password you just set to activate your account.`,
        })
      }
      return NextResponse.json(
        { message: 'An account with this email already exists.' },
        { status: 409 },
      )
    }

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: assignedRole,
        emailVerified: false,
      },
    })

    await sendNewVerificationToken(user)

    // No session is created here -- the account only becomes usable after
    // the user opens the email link and signs in with their password.
    return NextResponse.json(
      {
        ok: true,
        message: `We sent a verification link to ${normalizedEmail}. Open it and sign in with the password you just set to activate your account.`,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('[POST /api/auth/register]', error)
    return NextResponse.json({ message: 'Internal server error.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
