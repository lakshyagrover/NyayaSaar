import { NextResponse } from 'next/server'
import { prisma } from './prisma.js'

// Returns another hearing of this same user at the exact same date and
// time, if any. No time entered means "time TBD", which isn't a real clash.
// Cancelled hearings don't block the slot.
export async function findClash(userId, date, time, excludeId = null) {
  if (!time) return null
  const dayStart = new Date(date)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(dayStart)
  dayEnd.setDate(dayEnd.getDate() + 1)

  return prisma.hearing.findFirst({
    where: {
      userId,
      date: { gte: dayStart, lt: dayEnd },
      time,
      status: { not: 'CANCELLED' },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    include: { case: { select: { title: true, caseNumber: true } } },
  })
}

export function clashResponse(clash, time) {
  return NextResponse.json(
    {
      conflict: true,
      message: `You already have a hearing for "${clash.case.title}" (${clash.case.caseNumber}) at ${time} on this date.`,
    },
    { status: 409 },
  )
}
