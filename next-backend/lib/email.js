// Verification emails via Gmail SMTP using nodemailer and a Google App
// Password (not the real Gmail password). When GMAIL_USER /
// GMAIL_APP_PASSWORD aren't set, the link is printed to the server
// terminal instead so the flow still works in local dev.
import nodemailer from 'nodemailer'

let transporter = null

function getTransporter() {
  if (transporter) return transporter
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  })
  return transporter
}

export async function sendVerificationEmail({ to, name, link }) {
  const subject = 'Verify your email to activate your NyayaSaar account'
  const html = `
    <p>Hi ${name},</p>
    <p>Click the link below and sign in with the password you set during registration to activate your NyayaSaar account.</p>
    <p><a href="${link}">${link}</a></p>
    <p>This link expires in 1 hour. If you did not request this, you can ignore this email.</p>
  `

  if (!process.env.GMAIL_USER?.trim() || !process.env.GMAIL_APP_PASSWORD?.trim()) {
    console.log(`[Email] GMAIL_USER / GMAIL_APP_PASSWORD not set -- verification link for ${to}:\n${link}`)
    return { ok: true, devMode: true }
  }

  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `NyayaSaar <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
    })
    return { ok: true, devMode: false }
  } catch (error) {
    console.error('[Email] Failed to send verification email:', error.message)
    return { ok: false }
  }
}
