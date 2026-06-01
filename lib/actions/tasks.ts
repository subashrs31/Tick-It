'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// Reuse getUser logic (in a real app, this would be a shared utility)
async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) throw new Error('Unauthorized')

    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    return dbUser!
}

export async function createTask(formData: FormData) {
    const user = await getUser()
    const title = formData.get('title') as string
    const projectId = formData.get('projectId') as string
    const sectionId = formData.get('sectionId') as string
    const description = formData.get('description') as string
    const priority = formData.get('priority') as string
    const dueDate = formData.get('dueDate') as string
    const parentTaskId = formData.get('parentTaskId') as string | null

    if (!title || !projectId) return { error: 'Missing Required Fields' }

    // Get current max order in the section to append
    const lastTask = await prisma.task.findFirst({
        where: { sectionId: sectionId || undefined },
        orderBy: { order: 'desc' }
    })
    const newOrder = (lastTask?.order ?? -1) + 1

    const tags = formData.get('tags') as string

    const task = await prisma.task.create({
        data: {
            title,
            description,
            priority: (priority as any) || 'MEDIUM',
            dueDate: dueDate ? new Date(dueDate) : undefined,
            creatorId: user.id,
            assigneeId: formData.get('assigneeId') as string || undefined,
            projectId,
            sectionId: sectionId || undefined, // Handle backlog if no section
            parentTaskId: parentTaskId || undefined,
            order: newOrder,
            tags: tags ? tags.split(',').filter(t => t.trim() !== '') : [],
        },
    })

    revalidatePath(`/dashboard/projects/${projectId}`)
    return { success: true, task }
}

export async function updateTaskStatus(taskId: string, status: string) {
    // Should validate inputs against Enum
    await prisma.task.update({
        where: { id: taskId },
        data: { status: status as any }
    })
    revalidatePath('/dashboard')
    return { success: true }
}

export async function markTaskAsDone(taskId: string, projectId: string) {
    await getUser()

    // Find the "Done" section for this project
    const doneSection = await prisma.section.findFirst({
        where: {
            projectId,
            name: {
                equals: 'Done',
                mode: 'insensitive'
            }
        }
    })

    if (!doneSection) {
        return { error: 'Could not find "Done" section. Please ensure a section named "Done" exists.' }
    }

    // Get max order in Done section
    const lastTask = await prisma.task.findFirst({
        where: { sectionId: doneSection.id },
        orderBy: { order: 'desc' }
    })
    const newOrder = (lastTask?.order ?? -1) + 1

    await prisma.task.update({
        where: { id: taskId },
        data: {
            sectionId: doneSection.id,
            status: 'DONE',
            order: newOrder
        }
    })

    revalidatePath(`/dashboard/projects/${projectId}`)
    return { success: true }
}

export async function unmarkTaskAsDone(taskId: string, projectId: string) {
    await getUser()

    // Find the first section that is NOT named "Done"
    const targetSection = await prisma.section.findFirst({
        where: {
            projectId,
            NOT: {
                name: {
                    equals: 'Done',
                    mode: 'insensitive'
                }
            }
        },
        orderBy: { order: 'asc' }
    })

    if (!targetSection) {
        return { error: 'Could not find a section to move the task back to.' }
    }

    // Get max order in target section
    const lastTask = await prisma.task.findFirst({
        where: { sectionId: targetSection.id },
        orderBy: { order: 'desc' }
    })
    const newOrder = (lastTask?.order ?? -1) + 1

    await prisma.task.update({
        where: { id: taskId },
        data: {
            sectionId: targetSection.id,
            status: 'TODO',
            order: newOrder
        }
    })

    revalidatePath(`/dashboard/projects/${projectId}`)
    return { success: true }
}

export async function updateTaskOrder(taskId: string, newOrder: number, newSectionId: string, projectId: string) {
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: { status: true }
    })

    const destSection = await prisma.section.findUnique({
        where: { id: newSectionId },
        select: { name: true }
    })

    const isDoneSection = destSection?.name.toLowerCase() === 'done'
    let newStatus = task?.status

    if (isDoneSection && task?.status !== 'DONE') {
        newStatus = 'DONE'
    } else if (!isDoneSection && task?.status === 'DONE') {
        newStatus = 'TODO' // Reset to default status when moved out of Done
    }

    await prisma.task.update({
        where: { id: taskId },
        data: {
            order: newOrder,
            sectionId: newSectionId,
            status: newStatus as any
        }
    })

    if (projectId) {
        revalidatePath(`/dashboard/projects/${projectId}`)
    }

    return { success: true }
}

export async function updateTask(formData: FormData) {
    const taskId = formData.get('taskId') as string
    const title = formData.get('title') as string
    const description = formData.get('description') as string
    const priority = formData.get('priority') as string
    const dueDate = formData.get('dueDate') as string
    const projectId = formData.get('projectId') as string

    const assigneeId = formData.get('assigneeId') as string
    const tags = formData.get('tags') as string

    const task = await prisma.task.update({
        where: { id: taskId },
        data: {
            title: title || undefined,
            description: description !== null ? description : undefined,
            priority: (priority as any) || undefined,
            dueDate: dueDate ? new Date(dueDate) : (dueDate === '' ? null : undefined),
            assigneeId: assigneeId !== undefined ? (assigneeId === '' ? null : assigneeId) : undefined,
            tags: tags !== null ? tags.split(',').filter(t => t.trim() !== '') : undefined,
        },
    })

    if (projectId) {
        revalidatePath(`/dashboard/projects/${projectId}`)
    }

    return { success: true, task }
}

export async function deleteTask(taskId: string, projectId: string) {
    await prisma.task.delete({
        where: { id: taskId }
    })

    if (projectId) {
        revalidatePath(`/dashboard/projects/${projectId}`)
    }

    return { success: true }
}

export async function createComment(taskId: string, content: string, projectId?: string) {
    const user = await getUser()

    const comment = await prisma.comment.create({
        data: {
            content,
            taskId,
            userId: user.id
        },
        include: {
            user: true
        }
    })

    if (projectId) {
        revalidatePath(`/dashboard/projects/${projectId}`)
    }

    return { success: true, comment }
}

export async function getTaskDetails(taskId: string) {
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
            assignee: true,
            creator: true,
            // @ts-ignore
            attachments: {
                include: { uploader: true },
                orderBy: { createdAt: 'desc' }
            },
            comments: {
                include: { user: true },
                orderBy: { createdAt: 'desc' }
            },
            subTasks: {
                include: { assignee: true },
                orderBy: { order: 'asc' }
            }
        }
    })

    if (!task) {
        return { error: 'Task not found' }
    }

    return { success: true, task }
}

export async function getDelegatedTasks() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) return []

    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    if (!dbUser) return []

    return await prisma.task.findMany({
        where: {
            creatorId: dbUser.id,
            assigneeId: { not: dbUser.id }, // Assigned to someone else, assuming I am the creator
            status: { not: 'DONE' }
        },
        include: {
            project: true,
            assignee: true
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function getCompletedTasks() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) return []

    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    if (!dbUser) return []

    return await prisma.task.findMany({
        where: {
            assigneeId: dbUser.id,
            status: 'DONE'
        },
        include: {
            project: true,
            assignee: true
        },
        orderBy: { updatedAt: 'desc' },
        take: 50
    })
}
