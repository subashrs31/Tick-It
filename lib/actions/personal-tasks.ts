'use server'

import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) {
        throw new Error('Unauthorized')
    }
    // We assume user exists in DB as sync is handled elsewhere or we can double check
    return { id: user.id }
}

export async function getPersonalTasks() {
    const user = await getUser()
    return await prisma.personalTask.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' }
    })
}

export async function createPersonalTask(title: string) {
    const user = await getUser()
    if (!title.trim()) return { error: 'Title required' }

    await prisma.personalTask.create({
        data: {
            title,
            userId: user.id
        }
    })
    revalidatePath('/dashboard/tasks')
    return { success: true }
}

export async function togglePersonalTask(id: string, completed: boolean) {
    const user = await getUser()
    await prisma.personalTask.update({
        where: { id, userId: user.id },
        data: { completed }
    })
    revalidatePath('/dashboard/tasks')
    return { success: true }
}

export async function deletePersonalTask(id: string) {
    const user = await getUser()
    await prisma.personalTask.delete({
        where: { id, userId: user.id }
    })
    revalidatePath('/dashboard/tasks')
    return { success: true }
}
