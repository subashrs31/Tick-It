'use client'

import Link from 'next/link'
import { User, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'

export function DelegatedTasksList({ tasks }: { tasks: any[] }) {
    if (tasks.length === 0) {
        return (
            <div className="p-12 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                <User className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>You haven't delegated any tasks yet.</p>
                <p className="text-sm mt-1">Tasks you assign to others will appear here.</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {tasks.map(task => (
                <div key={task.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 flex items-center justify-between group hover:border-primary/50 transition-all">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-muted-foreground bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                                {task.project.name}
                            </span>
                            {task.priority === 'URGENT' && <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-100 px-1.5 rounded">URGENT</span>}
                        </div>
                        <h4 className="font-medium">{task.title}</h4>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                            <span className="text-xs text-muted-foreground mb-1">Assigned to</span>
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                                    {task.assignee?.name?.charAt(0) || '?'}
                                </div>
                                <span className="text-sm font-medium">{task.assignee?.name || 'Unassigned'}</span>
                            </div>
                        </div>

                        <Link
                            href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-primary transition-colors"
                        >
                            <ArrowRight size={18} />
                        </Link>
                    </div>
                </div>
            ))}
        </div>
    )
}
