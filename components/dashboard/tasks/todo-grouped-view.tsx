'use client'

import { format, isToday, isPast, isFuture } from 'date-fns'
import Link from 'next/link'
import { Calendar, AlertCircle, Clock, Layout } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ToDoGroupedView({ tasks }: { tasks: any[] }) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const groups = {
        overdue: tasks.filter(t => t.dueDate && new Date(t.dueDate) < today),
        today: tasks.filter(t => t.dueDate && isToday(new Date(t.dueDate))),
        next: tasks.filter(t => t.dueDate && new Date(t.dueDate) > today),
        unscheduled: tasks.filter(t => !t.dueDate)
    }

    const TaskItem = ({ task }: { task: any }) => (
        <Link
            href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
            className="flex items-center gap-3 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg hover:border-primary transition-all group"
        >
            <div className={cn(
                "w-1 h-8 rounded-full",
                task.priority === 'URGENT' ? 'bg-red-500' :
                    task.priority === 'HIGH' ? 'bg-orange-500' :
                        'bg-blue-500'
            )} />
            <div className="flex-1 overflow-hidden">
                <h4 className="text-sm font-medium truncate">{task.title}</h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">{task.project.name}</span>
                    {task.assignee && (
                        <span title={task.assignee.name} className="flex items-center gap-1">
                            • {task.assignee.name.split(' ')[0]}
                        </span>
                    )}
                </div>
            </div>
            {task.dueDate && (
                <div className={cn(
                    "text-xs font-medium px-2 py-1 rounded",
                    isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate))
                        ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                )}>
                    {format(new Date(task.dueDate), 'MMM d')}
                </div>
            )}
        </Link>
    )

    return (
        <div className="space-y-8">
            {/* Overdue Section */}
            {groups.overdue.length > 0 && (
                <section>
                    <h3 className="flex items-center gap-2 text-red-600 font-semibold mb-3 text-sm uppercase tracking-wide">
                        <AlertCircle size={16} /> Overdue
                    </h3>
                    <div className="space-y-2">
                        {groups.overdue.map(task => <TaskItem key={task.id} task={task} />)}
                    </div>
                </section>
            )}

            {/* Today Section */}
            <section>
                <h3 className="flex items-center gap-2 text-primary font-semibold mb-3 text-sm uppercase tracking-wide">
                    <Calendar size={16} /> Today
                </h3>
                <div className="space-y-2">
                    {groups.today.length === 0 && (
                        <div className="text-sm text-muted-foreground italic pl-2">No tasks due today.</div>
                    )}
                    {groups.today.map(task => <TaskItem key={task.id} task={task} />)}
                </div>
            </section>

            {/* Next Section */}
            {groups.next.length > 0 && (
                <section>
                    <h3 className="flex items-center gap-2 text-blue-600 font-semibold mb-3 text-sm uppercase tracking-wide">
                        <Clock size={16} /> Upcoming
                    </h3>
                    <div className="space-y-2">
                        {groups.next.map(task => <TaskItem key={task.id} task={task} />)}
                    </div>
                </section>
            )}

            {/* Unscheduled Section */}
            {groups.unscheduled.length > 0 && (
                <section>
                    <h3 className="flex items-center gap-2 text-gray-500 font-semibold mb-3 text-sm uppercase tracking-wide">
                        <Layout size={16} /> Unscheduled
                    </h3>
                    <div className="space-y-2">
                        {groups.unscheduled.map(task => <TaskItem key={task.id} task={task} />)}
                    </div>
                </section>
            )}
        </div>
    )
}
