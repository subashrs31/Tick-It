import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

async function getStats() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) return null

    const dbUser = await prisma.user.findUnique({
        where: { email: user.email },
        include: {
            _count: {
                select: {
                    assignedTasks: true,
                    teams: true,
                }
            }
        }
    })

    if (!dbUser) return null

    const completedTasks = await prisma.task.count({
        where: {
            assigneeId: dbUser.id,
            status: 'DONE'
        }
    })

    const overdueTasks = await prisma.task.count({
        where: {
            assigneeId: dbUser.id,
            dueDate: { lt: new Date() },
            status: { not: 'DONE' }
        }
    })

    return {
        totalTasks: dbUser._count.assignedTasks,
        completedTasks,
        overdueTasks,
        teamCount: dbUser._count.teams
    }
}

export default async function DashboardPage() {
    const stats = await getStats()

    if (!stats) return <div>Loading...</div>

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back to your TeamSpace.</p>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800">
                    <h3 className="text-sm font-medium text-muted-foreground">My Tasks</h3>
                    <div className="mt-2 text-2xl font-bold">{stats.totalTasks}</div>
                </div>
                <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800">
                    <h3 className="text-sm font-medium text-muted-foreground">Completed</h3>
                    <div className="mt-2 text-2xl font-bold">{stats.completedTasks}</div>
                </div>
                <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800">
                    <h3 className="text-sm font-medium text-muted-foreground">Overdue</h3>
                    <div className="mt-2 text-2xl font-bold text-red-500">{stats.overdueTasks}</div>
                </div>
                <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800">
                    <h3 className="text-sm font-medium text-muted-foreground">TeamSpaces</h3>
                    <div className="mt-2 text-2xl font-bold">{stats.teamCount}</div>
                </div>
            </div>

            <div className="mt-8 p-12 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-center flex flex-col items-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-4">
                    <Calendar size={32} />
                </div>
                <h2 className="text-xl font-semibold mb-2">Get started with a new project</h2>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Projects are where you and your team can organize tasks, set deadlines, and achieve goals together.
                </p>
                <CreateProjectDialog />
            </div>
        </div>
    )
}

import { Calendar } from 'lucide-react'
import { CreateProjectDialog } from './projects/create-project-dialog'

