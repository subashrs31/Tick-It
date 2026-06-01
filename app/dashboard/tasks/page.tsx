import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { TasksView } from '@/components/dashboard/tasks/tasks-view'
import { getDelegatedTasks, getCompletedTasks } from '@/lib/actions/tasks'
import { getPersonalTasks } from '@/lib/actions/personal-tasks'

async function getAssignedTasks() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user || !user.email) return []

    // We need to find the db user first to get the ID
    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    if (!dbUser) return []

    return await prisma.task.findMany({
        where: {
            assigneeId: dbUser.id,
            status: { not: 'DONE' }
        },
        include: {
            project: true,
            assignee: true
        },
        orderBy: { dueDate: 'asc' }
    })
}

export default async function MyTasksPage() {
    // Parallel data fetching
    const [assignedTasks, delegatedTasks, personalTasks, completedTasks] = await Promise.all([
        getAssignedTasks(),
        getDelegatedTasks(),
        getPersonalTasks(),
        getCompletedTasks()
    ])

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">My Tasks</h1>
            <TasksView
                assignedTasks={assignedTasks}
                delegatedTasks={delegatedTasks}
                personalTasks={personalTasks}
                completedTasks={completedTasks}
            />
        </div>
    )
}
