"use client"

import { Draggable } from '@hello-pangea/dnd'
import { Calendar, UserCircle2, Pencil, CheckCircle2, PlusSquare, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getTagColor } from '@/components/dashboard/tag-selector'
import { Badge } from '@/components/ui/badge'
import { EditTaskDialog } from '@/components/dashboard/edit-task-dialog'
import { CreateSubtaskDialog } from '@/components/dashboard/create-subtask-dialog'
import { markTaskAsDone, unmarkTaskAsDone } from '@/lib/actions/tasks'
import { toast } from 'sonner'

interface TaskCardProps {
    task: any
    index: number
    projectId: string
}

export function TaskCard({ task, index, projectId }: TaskCardProps) {
    const [editOpen, setEditOpen] = useState(false)
    const [subtaskOpen, setSubtaskOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function onMarkDone(e: React.MouseEvent) {
        e.stopPropagation()
        setLoading(true)
        try {
            if (task.status === 'DONE') {
                const result = await unmarkTaskAsDone(task.id, projectId)
                if (result.success) {
                    toast.success('Task marked as incomplete')
                } else {
                    toast.error(result.error || 'Failed to update task')
                }
            } else {
                const result = await markTaskAsDone(task.id, projectId)
                if (result.success) {
                    toast.success('Task marked as done')
                } else {
                    toast.error(result.error || 'Failed to update task')
                }
            }
        } catch (err) {
            toast.error('An error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <Draggable draggableId={task.id} index={index}>
                {(provided, snapshot) => (
                    <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        onClick={() => router.push(`/dashboard/projects/${projectId}/tasks/${task.id}`)}
                        className={cn(
                            "bg-white dark:bg-gray-800 p-3 rounded-md shadow-sm border border-gray-200 dark:border-gray-700 mb-2 group hover:border-primary transition-colors cursor-pointer relative",
                            snapshot.isDragging && "shadow-lg rotate-2",
                            task.status === 'DONE' && "opacity-75"
                        )}
                    >
                        <div className="flex justify-between items-start mb-2 pr-20">
                            <span className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight",
                                task.priority === 'URGENT' && "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200",
                                task.priority === 'HIGH' && "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-200",
                                task.priority === 'MEDIUM' && "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200",
                                task.priority === 'LOW' && "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
                            )}>
                                {task.priority || 'MEDIUM'}
                            </span>

                            <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                <button
                                    onClick={onMarkDone}
                                    disabled={loading}
                                    title="Mark as Done"
                                    className={cn(
                                        "p-1.5 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-gray-400 hover:text-emerald-600 transition-all",
                                        task.status === 'DONE' && "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30"
                                    )}
                                >
                                    {loading ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setSubtaskOpen(true)
                                    }}
                                    disabled={task.status === 'DONE'}
                                    title={task.status === 'DONE' ? "Cannot add sub-task to completed task" : "Add Sub-task"}
                                    className={cn(
                                        "p-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/30 text-gray-400 hover:text-blue-600 transition-all",
                                        task.status === 'DONE' && "opacity-50 cursor-not-allowed hover:bg-transparent hover:text-gray-400"
                                    )}
                                >
                                    <PlusSquare size={12} />
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setEditOpen(true);
                                    }}
                                    title="Edit Task"
                                    className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary transition-all"
                                >
                                    <Pencil size={12} />
                                </button>
                            </div>
                        </div>

                        <h4 className={cn(
                            "text-sm font-medium text-gray-800 dark:text-gray-200 mb-2",
                            task.status === 'DONE' && "line-through text-gray-400"
                        )}>
                            {task.title}
                        </h4>

                        {task.tags && task.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                                {task.tags.map((tag: string) => (
                                    <div
                                        key={tag}
                                        className={cn(
                                            "text-[9px] px-1.5 py-0.5 rounded border font-medium truncate max-w-[80px]",
                                            getTagColor(tag)
                                        )}
                                    >
                                        {tag}
                                    </div>
                                ))}
                            </div>
                        )}

                        {task.subTasks && task.subTasks.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-gray-400 mb-2">
                                <span className="font-bold">{task.subTasks.length} sub-tasks</span>
                            </div>
                        )}

                        <div className="flex items-center justify-between text-xs text-muted-foreground mt-3">
                            <div className="flex items-center gap-1">
                                {task.dueDate && (
                                    <>
                                        <Calendar size={12} />
                                        <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                                    </>
                                )}
                            </div>

                            <div className="flex items-center gap-1">
                                {task.assignee ? (
                                    <div title={task.assignee.name || 'Assigned'} className="relative">
                                        {task.assignee.avatarUrl ? (
                                            <img
                                                src={task.assignee.avatarUrl}
                                                alt={task.assignee.name}
                                                className="w-5 h-5 rounded-full object-cover border border-gray-100 dark:border-gray-700"
                                            />
                                        ) : (
                                            <div className="w-5 h-5 bg-primary/20 rounded-full flex items-center justify-center text-[10px] text-primary font-bold uppercase border border-primary/10">
                                                {task.assignee.name?.[0] || task.assignee.email?.[0]}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <UserCircle2 size={16} className="text-gray-300" />
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </Draggable>

            <EditTaskDialog
                task={task}
                projectId={projectId}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            <CreateSubtaskDialog
                parentTask={task}
                projectId={projectId}
                sectionId={task.sectionId}
                open={subtaskOpen}
                onOpenChange={setSubtaskOpen}
            />
        </>
    )
}
