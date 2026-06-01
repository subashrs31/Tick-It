'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

export async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) {
        throw new Error('Unauthorized')
    }

    return await prisma.user.upsert({
        where: { id: user.id },
        update: {
            email: user.email,
            name: user.user_metadata?.full_name || user.email.split('@')[0],
        },
        create: {
            id: user.id,
            email: user.email,
            name: user.user_metadata?.full_name || user.email.split('@')[0],
        }
    })
}

export async function createTeamSpace(formData: FormData) {
    const user = await getUser()
    const name = formData.get('name') as string

    if (!name) return { error: 'Name is required' }

    const existing = await prisma.teamSpace.findFirst({
        where: {
            name,
            members: { some: { userId: user.id } }
        }
    })

    if (existing) return { error: 'A TeamSpace with this name already exists' }

    const team = await prisma.teamSpace.create({
        data: {
            name,
            members: {
                create: { userId: user.id, role: 'ADMIN' }
            }
        }
    })

    revalidatePath('/dashboard')
    const cookieStore = await cookies()
    cookieStore.set('activeTeamSpaceId', team.id)
    return { success: true, teamId: team.id }
}

export async function setActiveTeamSpace(teamId: string) {
    const cookieStore = await cookies()
    cookieStore.set('activeTeamSpaceId', teamId)
    revalidatePath('/dashboard')
    return { success: true }
}

export async function createProject(formData: FormData) {
    const user = await getUser()
    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const teamId = formData.get('teamId') as string
    const color = formData.get('color') as string

    if (!name) return { error: 'Name is required' }

    let activeTeamId = teamId
    if (!activeTeamId) {
        let team = await prisma.teamSpace.findFirst({
            where: { members: { some: { userId: user.id } } }
        })

        if (!team) {
            team = await prisma.teamSpace.create({
                data: {
                    name: `${user.name}'s TeamSpace`,
                    members: {
                        create: { userId: user.id, role: 'ADMIN' }
                    }
                }
            })
        }
        activeTeamId = team.id
    }

    // Uniqueness check
    const existing = await prisma.project.findFirst({
        where: {
            name,
            teamId: activeTeamId
        }
    })

    if (existing) return { error: 'A project with this name already exists in this TeamSpace' }

    const project = await prisma.project.create({
        data: {
            name,
            description,
            color: color || '#10B981',
            ownerId: user.id,
            teamId: activeTeamId,
            sections: {
                create: [
                    { name: 'To Do', order: 0, color: '#94A3B8' },
                    { name: 'In Progress', order: 1, color: '#3B82F6' },
                    { name: 'Done', order: 2, color: '#10B981' }
                ]
            }
        },
    })

    revalidatePath('/dashboard/projects')
    return { success: true, projectId: project.id }
}

export async function createFolder(formData: FormData) {
    const user = await getUser()
    const name = formData.get('name') as string
    const projectId = formData.get('projectId') as string
    const color = formData.get('color') as string

    if (!name || !projectId) return { error: 'Missing required fields' }

    const folder = await prisma.folder.create({
        data: {
            name,
            projectId,
            color: color || '#6B7280',
        }
    })

    revalidatePath(`/dashboard/projects/${projectId}`)
    return { success: true, folder }
}

export async function createSection(formData: FormData) {
    const user = await getUser()
    const name = formData.get('name') as string
    const projectId = formData.get('projectId') as string
    const color = formData.get('color') as string
    const order = parseInt(formData.get('order') as string || '0')

    if (!name || !projectId) return { error: 'Missing required fields' }

    const section = await prisma.section.create({
        data: {
            name,
            projectId,
            color: color || '#94A3B8',
            order,
        }
    })

    revalidatePath(`/dashboard/projects/${projectId}`)
    return { success: true, section }
}

export async function updateSection(formData: FormData) {
    const user = await getUser()
    const sectionId = formData.get('sectionId') as string
    const name = formData.get('name') as string
    const color = formData.get('color') as string

    if (!sectionId || !name) return { error: 'Missing required fields' }

    const section = await prisma.section.update({
        where: { id: sectionId },
        data: {
            name,
            color: color || undefined,
        },
        select: { projectId: true }
    })

    revalidatePath(`/dashboard/projects/${section.projectId}`)
    return { success: true }
}

export async function deleteSection(sectionId: string) {
    await getUser()

    const section = await prisma.section.delete({
        where: { id: sectionId },
        select: { projectId: true }
    })

    revalidatePath(`/dashboard/projects/${section.projectId}`)
    return { success: true }
}

export async function getProjects(teamId?: string, includeArchived = false) {
    const user = await getUser()
    return await prisma.project.findMany({
        where: {
            teamId: teamId || undefined,
            archived: includeArchived ? undefined : false,
            team: {
                members: {
                    some: {
                        userId: user.id
                    }
                }
            }
        },
        include: {
            team: true,
            owner: true,
            _count: {
                select: { tasks: true }
            }
        },
        orderBy: { updatedAt: 'desc' }
    })
}

export async function getArchivedProjects(teamId: string) {
    const user = await getUser()
    return await prisma.project.findMany({
        where: {
            teamId,
            archived: true,
            team: {
                members: {
                    some: {
                        userId: user.id
                    }
                }
            }
        },
        include: {
            team: true,
        },
        orderBy: { updatedAt: 'desc' }
    })
}

export async function getProjectById(id: string) {
    const user = await getUser()
    // Add auth check: user must be in the team that owns the project
    const project = await prisma.project.findUnique({
        where: { id },
        include: {
            sections: {
                include: {
                    tasks: {
                        orderBy: { order: 'asc' },
                        include: {
                            assignee: true,
                            subTasks: {
                                include: {
                                    assignee: true,
                                    _count: { select: { comments: true } }
                                }
                            },
                            _count: { select: { comments: true } }
                        }
                    }
                },
                orderBy: { order: 'asc' }
            },
            team: true,
            owner: true
        }
    })

    // Basic permissions check
    if (!project) return null

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: project.teamId
            }
        }
    })

    if (!isMember) throw new Error("Unauthorized Access to Project")

    return project
}

export async function getTeamSpaces() {
    const user = await getUser()
    return await prisma.teamSpace.findMany({
        where: {
            members: {
                some: {
                    userId: user.id
                }
            }
        },
        orderBy: { name: 'asc' }
    })
}

export async function updateProject(formData: FormData) {
    const user = await getUser()
    const projectId = formData.get('projectId') as string
    const name = formData.get('name') as string

    if (!projectId || !name) return { error: 'Missing required fields' }

    // Auth check
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { teamId: true }
    })

    if (!project) return { error: 'Project not found' }

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: project.teamId
            }
        }
    })

    if (!isMember) return { error: 'Unauthorized' }

    await prisma.project.update({
        where: { id: projectId },
        data: { name }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function deleteProject(projectId: string) {
    const user = await getUser()

    // Auth check
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { teamId: true }
    })

    if (!project) return { error: 'Project not found' }

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: project.teamId
            }
        }
    })

    if (!isMember) return { error: 'Unauthorized' }

    await prisma.project.delete({
        where: { id: projectId }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function moveProject(projectId: string, targetTeamId: string) {
    const user = await getUser()

    // Auth check
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { teamId: true }
    })

    if (!project) return { error: 'Project not found' }

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: project.teamId
            }
        }
    })

    if (!isMember) return { error: 'Unauthorized' }

    // Target team check
    const isTargetMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: targetTeamId
            }
        }
    })

    if (!isTargetMember) return { error: 'You are not a member of the target TeamSpace' }

    await prisma.project.update({
        where: { id: projectId },
        data: { teamId: targetTeamId }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function archiveProject(projectId: string, archived: boolean) {
    const user = await getUser()

    // Auth check
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { teamId: true }
    })

    if (!project) return { error: 'Project not found' }

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: project.teamId
            }
        }
    })

    if (!isMember) return { error: 'Unauthorized' }

    await prisma.project.update({
        where: { id: projectId },
        data: { archived }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function bulkArchiveProjects(projectIds: string[], archived: boolean) {
    const user = await getUser()

    if (!projectIds.length) return { success: true }

    // Optimization: We could verify membership for all projects, but for now we trust the UI state + simple individual checks or just mass update where user is member.
    // Better security: Update where id IN projectIds AND team.members has user.

    await prisma.project.updateMany({
        where: {
            id: { in: projectIds },
            team: {
                members: {
                    some: {
                        userId: user.id
                    }
                }
            }
        },
        data: { archived }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function duplicateProject(projectId: string) {
    const user = await getUser()

    const sourceProject = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
            sections: {
                include: {
                    tasks: true
                }
            }
        }
    })

    if (!sourceProject) return { error: 'Project not found' }

    const isMember = await prisma.teamSpaceMember.findUnique({
        where: {
            userId_teamId: {
                userId: user.id,
                teamId: sourceProject.teamId
            }
        }
    })

    if (!isMember) return { error: 'Unauthorized' }

    const result = await prisma.$transaction(async (tx) => {
        const newProject = await tx.project.create({
            data: {
                name: `${sourceProject.name} (Copy)`,
                description: sourceProject.description,
                color: sourceProject.color,
                teamId: sourceProject.teamId,
                ownerId: user.id,
            }
        })

        for (const section of sourceProject.sections) {
            const newSection = await tx.section.create({
                data: {
                    name: section.name,
                    color: section.color,
                    order: section.order,
                    projectId: newProject.id,
                }
            })

            if (section.tasks.length > 0) {
                await tx.task.createMany({
                    data: section.tasks.map(task => ({
                        title: task.title,
                        description: task.description,
                        status: task.status,
                        priority: task.priority,
                        order: task.order,
                        creatorId: user.id,
                        projectId: newProject.id,
                        sectionId: newSection.id,
                        tags: task.tags,
                    }))
                })
            }
        }
        return newProject
    })

    revalidatePath('/dashboard')
    return { success: true, projectId: result.id }
}

export async function logout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    redirect('/login')
}
