
import { getTaskDetails } from '@/lib/actions/tasks'
import { TaskDetailView } from '@/components/dashboard/task-details/task-detail-view'

export default async function TaskPage({ params }: { params: { id: string, taskId: string } }) {
    const { task, error } = await getTaskDetails(params.taskId)

    if (error || !task) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground italic">
                Task not found or an error occurred.
            </div>
        )
    }

    return <TaskDetailView task={task} projectId={params.id} />
}
