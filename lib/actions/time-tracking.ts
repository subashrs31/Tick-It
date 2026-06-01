'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) throw new Error('Unauthorized')

    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    return dbUser!
}

export async function getActiveSession() {
    try {
        const user = await getUser()
        const session = await prisma.timeEntry.findFirst({
            where: {
                userId: user.id,
                clockOut: null
            },
            orderBy: {
                clockIn: 'desc'
            }
        })
        return session
    } catch (error) {
        return null
    }
}

export async function clockIn(lat?: number, lng?: number) {
    const user = await getUser()

    // Check if already clocked in
    const activeSession = await getActiveSession()
    if (activeSession) return { error: 'Already clocked in' }

    const session = await prisma.timeEntry.create({
        data: {
            userId: user.id,
            clockIn: new Date(),
            latIn: lat,
            lngIn: lng
        }
    })

    revalidatePath('/dashboard')
    return { success: true, session }
}

export async function clockOut(sessionId: string, lat?: number, lng?: number) {
    const user = await getUser()

    const session = await prisma.timeEntry.findUnique({
        where: { id: sessionId }
    })

    if (!session || session.userId !== user.id) {
        return { error: 'Session not found' }
    }

    if (session.clockOut) {
        return { error: 'Already clocked out' }
    }

    const clockOutTime = new Date()
    const duration = Math.floor((clockOutTime.getTime() - session.clockIn.getTime()) / 1000)

    const updatedSession = await prisma.timeEntry.update({
        where: { id: sessionId },
        data: {
            clockOut: clockOutTime,
            duration,
            latOut: lat,
            lngOut: lng
        }
    })

    revalidatePath('/dashboard')
    return { success: true, session: updatedSession }
}

export async function getTimeEntries(
    range: 'daily' | 'weekly' | 'monthly' = 'monthly',
    filters?: {
        month?: Date,
        date?: Date
    }
) {
    const user = await getUser()
    let startDate = new Date()
    let endDate: Date | undefined

    if (filters?.date) {
        // Specific date
        startDate = new Date(filters.date)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(filters.date)
        endDate.setHours(23, 59, 59, 999)
    } else if (filters?.month) {
        // Specific month
        startDate = new Date(filters.month)
        startDate.setDate(1)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(filters.month)
        endDate.setMonth(endDate.getMonth() + 1)
        endDate.setDate(0) // Last day of previous month
        endDate.setHours(23, 59, 59, 999)
    } else {
        // Default ranges relative to now
        const now = new Date()
        if (range === 'daily') {
            startDate.setHours(0, 0, 0, 0)
        } else if (range === 'weekly') {
            const day = startDate.getDay()
            const diff = startDate.getDate() - day + (day === 0 ? -6 : 1)
            startDate.setDate(diff)
            startDate.setHours(0, 0, 0, 0)
        } else {
            startDate.setDate(1)
            startDate.setHours(0, 0, 0, 0)
        }
    }

    const entries = await prisma.timeEntry.findMany({
        where: {
            userId: user.id,
            clockIn: {
                gte: startDate,
                ...(endDate && { lte: endDate })
            }
        },
        orderBy: {
            clockIn: 'desc'
        }
    })

    return entries
}
