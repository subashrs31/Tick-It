"use client"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Calendar as CalendarIcon, UserCircle2, MessageSquare, ChevronRight, ChevronDown, Clock, Flag, CheckCircle2 } from 'lucide-react'
import { cn } from "@/lib/utils"
import { useState } from "react"
import { format } from "date-fns"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { updateTask, createComment, markTaskAsDone, unmarkTaskAsDone } from "@/lib/actions/tasks"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { Loader2, User as UserIcon } from "lucide-react"
import { UserSelector } from "@/components/dashboard/user-selector"
import { User } from "@prisma/client"
import { EditTaskDialog } from "@/components/dashboard/edit-task-dialog"

interface ListViewProps {
    project: any
}

export default function ListView({ project }: ListViewProps) {
    const [selectedTask, setSelectedTask] = useState<any>(null)
    const [editOpen, setEditOpen] = useState(false)

    const handleShowEdit = (task: any) => {
        setSelectedTask(task)
        setEditOpen(true)
    }

    return (
        <div className="space-y-10 pb-20">
            {project.sections.map((section: any) => (
                <SectionBlock key={section.id} section={section} projectId={project.id} onShowEdit={handleShowEdit} />
            ))}
            {project.sections.length === 0 && (
                <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-10 text-center text-muted-foreground italic shadow-sm">
                    No sections found in this project.
                </div>
            )}

            {selectedTask && (
                <EditTaskDialog
                    task={selectedTask}
                    projectId={project.id}
                    open={editOpen}
                    onOpenChange={setEditOpen}
                />
            )}
        </div>
    )
}

function SectionBlock({ section, projectId, onShowEdit }: { section: any, projectId: string, onShowEdit: (task: any) => void }) {
    const [isExpanded, setIsExpanded] = useState(true)

    return (
        <div className="group/section-block">
            <div
                className="flex items-center gap-3 mb-3 px-1 cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown size={18} className="text-gray-400" /> : <ChevronRight size={18} className="text-gray-400" />}
                    <div
                        className="w-3 h-3 rounded-full shadow-sm"
                        style={{ backgroundColor: section.color || '#94A3B8' }}
                    />
                    <h3 className="font-bold text-sm uppercase tracking-widest text-gray-600 dark:text-gray-400 flex items-center gap-3">
                        {section.name}
                        <Badge variant="secondary" className="bg-gray-100 dark:bg-gray-800 text-gray-500 font-bold border-none h-5 px-1.5 min-w-[20px] justify-center">
                            {section.tasks.filter((t: any) => !t.parentTaskId).length}
                        </Badge>
                    </h3>
                </div>
                <div className="h-[1px] flex-1 bg-gray-100 dark:bg-gray-800/50" />
            </div>

            {isExpanded && (
                <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
                    <Table>
                        <TableHeader className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[45%] pl-4 h-9 text-[11px] font-bold uppercase tracking-wider text-gray-400">Task Name</TableHead>
                                <TableHead className="h-9 text-[11px] font-bold uppercase tracking-wider text-gray-400">Priority</TableHead>
                                <TableHead className="h-9 text-[11px] font-bold uppercase tracking-wider text-gray-400">Due Date</TableHead>
                                <TableHead className="h-9 text-[11px] font-bold uppercase tracking-wider text-gray-400">Assignee</TableHead>
                                <TableHead className="text-right pr-4 h-9 text-[11px] font-bold uppercase tracking-wider text-gray-400">Comments</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {section.tasks
                                .filter((t: any) => !t.parentTaskId)
                                .map((task: any) => (
                                    <TaskTree key={task.id} task={task} depth={0} projectId={projectId} onShowEdit={onShowEdit} />
                                ))
                            }
                            {section.tasks.filter((t: any) => !t.parentTaskId).length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground italic text-sm">
                                        No tasks in this section
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    )
}

function TaskTree({ task, depth, projectId, onShowEdit }: { task: any, depth: number, projectId: string, onShowEdit: (task: any) => void }) {
    const [dueDate, setDueDate] = useState<Date | undefined>(task.dueDate ? new Date(task.dueDate) : undefined)
    const [selectedUser, setSelectedUser] = useState<Partial<User> | null>(task.assignee || null)
    const [loading, setLoading] = useState(false)
    const [statusLoading, setStatusLoading] = useState(false)
    const [assigneeLoading, setAssigneeLoading] = useState(false)
    const router = useRouter()

    async function onDateChange(newDate: Date | undefined) {
        setDueDate(newDate)
        setLoading(true)
        const formData = new FormData()
        formData.append('taskId', task.id)
        formData.append('dueDate', newDate ? newDate.toISOString() : '')
        formData.append('projectId', projectId)

        try {
            const result = await updateTask(formData)
            if (result.success) {
                toast.success("Due date updated")
                router.refresh()
            } else {
                toast.error(result.error || "Failed to update date")
            }
        } catch (err) {
            toast.error("An error occurred")
        } finally {
            setLoading(false)
        }
    }

    async function onAssigneeChange(user: Partial<User> | null) {
        setSelectedUser(user)
        setAssigneeLoading(true)
        const formData = new FormData()
        formData.append('taskId', task.id)
        formData.append('assigneeId', user?.id || '')
        formData.append('projectId', projectId)

        try {
            const result = await updateTask(formData)
            if (result.success) {
                toast.success("Assignee updated")
                router.refresh()
            } else {
                toast.error(result.error || "Failed to update assignee")
            }
        } catch (err) {
            toast.error("An error occurred")
        } finally {
            setAssigneeLoading(false)
        }
    }

    async function toggleStatus() {
        if (statusLoading) return
        setStatusLoading(true)
        try {
            if (task.status === 'DONE') {
                await unmarkTaskAsDone(task.id, projectId)
                toast.success("Task marked as incomplete")
            } else {
                await markTaskAsDone(task.id, projectId)
                toast.success("Task marked as done")
            }
            router.refresh()
        } catch (err) {
            toast.error("Failed to update status")
        } finally {
            setStatusLoading(false)
        }
    }

    return (
        <>
            <TableRow
                className="group hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors cursor-pointer"
                onClick={() => router.push(`/dashboard/projects/${projectId}/tasks/${task.id}`)}
            >
                <TableCell className="font-medium">
                    <div className="flex items-center gap-2" style={{ paddingLeft: `${depth * 24}px` }}>
                        {depth > 0 && <div className="w-4 h-4 border-l-2 border-b-2 border-gray-200 dark:border-gray-700 rounded-bl-md -mt-2" />}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    toggleStatus()
                                }}
                                disabled={statusLoading}
                                className="focus:outline-none"
                            >
                                {statusLoading ? (
                                    <Loader2 size={16} className="animate-spin text-gray-300" />
                                ) : task.status === 'DONE' ? (
                                    <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                                ) : (
                                    <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 hover:border-emerald-500 transition-colors" />
                                )}
                            </button>
                            <span
                                onClick={() => onShowEdit(task)}
                                className={cn(
                                    "text-sm cursor-pointer hover:text-primary transition-colors",
                                    task.status === 'DONE' && "text-muted-foreground line-through"
                                )}
                            >
                                {task.title}
                            </span>
                        </div>
                    </div>
                </TableCell>
                <TableCell>
                    <span className={cn(
                        "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider",
                        task.priority === 'HIGH' || task.priority === 'URGENT'
                            ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                            : task.priority === 'MEDIUM'
                                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                    )}>
                        {task.priority || 'MEDIUM'}
                    </span>
                </TableCell>
                <TableCell>
                    <Popover>
                        <PopoverTrigger asChild>
                            <button
                                disabled={loading || task.status === 'DONE'}
                                className={cn(
                                    "flex items-center gap-2 text-sm transition-colors",
                                    !dueDate && "text-muted-foreground",
                                    dueDate && "text-primary font-medium",
                                    task.status !== 'DONE' && "hover:text-primary",
                                    task.status === 'DONE' && "text-gray-400 cursor-default"
                                )}
                            >
                                <CalendarIcon size={14} />
                                <span>{dueDate ? format(dueDate, 'MMM d, yyyy') : 'No date'}</span>
                            </button>
                        </PopoverTrigger>
                        {task.status !== 'DONE' && (
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={dueDate}
                                    onSelect={onDateChange}
                                    initialFocus
                                />
                            </PopoverContent>
                        )}
                    </Popover>
                </TableCell>
                <TableCell>
                    <div className="flex items-center gap-2">
                        {assigneeLoading && <Loader2 size={12} className="animate-spin text-muted-foreground" />}
                        <UserSelector
                            selectedUser={selectedUser}
                            onSelect={onAssigneeChange}
                            minimal
                            disabled={loading || task.status === 'DONE'}
                            placeholder="Assign..."
                        />
                        {!selectedUser && !assigneeLoading && (
                            <span className="text-[10px] text-gray-300 font-medium uppercase tracking-tight">Unassigned</span>
                        )}
                    </div>
                </TableCell>
                <TableCell className="text-right">
                    <Popover>
                        <PopoverTrigger asChild>
                            <button className="flex justify-end items-center gap-1.5 text-gray-400 hover:text-primary transition-colors cursor-pointer w-full group/comment">
                                <MessageSquare size={14} />
                                <span className="text-xs font-bold leading-none">{task._count?.comments || 0}</span>
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-0 overflow-hidden shadow-xl" align="end">
                            <CommentPanel taskId={task.id} projectId={projectId} initialCount={task._count?.comments || 0} />
                        </PopoverContent>
                    </Popover>
                </TableCell>
            </TableRow>
            {task.subTasks && task.subTasks.length > 0 &&
                task.subTasks.map((subTask: any) => (
                    <TaskTree key={subTask.id} task={subTask} depth={depth + 1} projectId={projectId} onShowEdit={onShowEdit} />
                ))
            }
        </>
    )
}



function CommentPanel({ taskId, projectId, initialCount }: { taskId: string, projectId: string, initialCount: number }) {
    const [content, setContent] = useState("")
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!content.trim() || loading) return

        setLoading(true)
        try {
            const result = await createComment(taskId, content, projectId)
            if (result.success) {
                toast.success("Comment added")
                setContent("")
                router.refresh()
            } else {
                toast.error("Failed to add comment")
            }
        } catch (err) {
            toast.error("An error occurred")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col">
            <div className="p-3 bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Comments ({initialCount})</h4>
            </div>
            <div className="p-3">
                <form onSubmit={handleSubmit} className="space-y-3">
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Write a comment..."
                        className="w-full min-h-[80px] text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md p-2 outline-none focus:ring-1 focus:ring-primary resize-none"
                    />
                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={loading || !content.trim()}
                            className="bg-primary text-white text-xs px-3 py-1.5 rounded-md font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2"
                        >
                            {loading && <Loader2 size={12} className="animate-spin" />}
                            Send
                        </button>
                    </div>
                </form>
            </div>
            <div className="bg-gray-50/30 dark:bg-gray-800/30 p-2 text-[10px] text-center text-gray-400 italic">
                View all comments in task detail view
            </div>
        </div>
    )
}

