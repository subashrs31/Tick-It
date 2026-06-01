"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Calendar, UserCircle2, Flag, Loader2 } from 'lucide-react'
import { cn } from "@/lib/utils"
import { useState } from 'react'
import { EditTaskDialog } from '@/components/dashboard/edit-task-dialog'
import { UserSelector } from '@/components/dashboard/user-selector'
import { User } from '@prisma/client'
import { updateTask } from '@/lib/actions/tasks'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface TableViewProps {
    project: any
}

const PRIORITIES = {
    URGENT: { label: 'Urgent', color: 'text-red-600 bg-red-50 dark:bg-red-900/20', iconColor: '#DC2626' },
    HIGH: { label: 'High', color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20', iconColor: '#EA580C' },
    MEDIUM: { label: 'Medium', color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20', iconColor: '#2563EB' },
    LOW: { label: 'Low', color: 'text-gray-600 bg-gray-50 dark:bg-gray-900/20', iconColor: '#4B5563' },
}
export default function TableView({ project }: TableViewProps) {
    const [selectedTask, setSelectedTask] = useState<any>(null)
    const [editOpen, setEditOpen] = useState(false)

    const allTasks = project.sections.flatMap((s: any) => s.tasks.map((t: any) => ({
        ...t,
        sectionName: s.name,
        sectionColor: s.color
    })))

    return (
        <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-[30px]"></TableHead>
                            <TableHead className="w-[300px]">Task Name</TableHead>
                            <TableHead>Assignee</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Priority</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Created At</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {allTasks.map((task: any) => (
                            <TaskRow
                                key={task.id}
                                task={task}
                                onShowEdit={(t) => {
                                    setSelectedTask(t)
                                    setEditOpen(true)
                                }}
                                projectId={project.id}
                            />
                        ))}
                        {allTasks.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-20">
                                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                        <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                                            <TableHead className="w-6 h-6" />
                                        </div>
                                        <span className="text-sm">No tasks in this project yet</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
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

function TaskRow({ task, onShowEdit, projectId }: { task: any, onShowEdit: (task: any) => void, projectId: string }) {
    const router = useRouter()
    const [selectedUser, setSelectedUser] = useState<Partial<User> | null>(task.assignee || null)
    const [assigneeLoading, setAssigneeLoading] = useState(false)
    const priorityInfo = PRIORITIES[task.priority as keyof typeof PRIORITIES] || PRIORITIES.MEDIUM

    async function onAssigneeChange(user: Partial<User> | null) {
        setSelectedUser(user)
        setAssigneeLoading(true)
        const formData = new FormData()
        formData.append('taskId', task.id)
        formData.append('assigneeId', user?.id || '')
        formData.append('projectId', projectId)

        try {
            const result = await updateTask(formData) as any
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

    return (
        <TableRow className="group hover:bg-gray-50 dark:hover:bg-gray-800/50">
            <TableCell>
                <div
                    className="w-3 h-3 rounded-sm border border-gray-300 dark:border-gray-600"
                />
            </TableCell>
            <TableCell className="font-medium">
                <span
                    onClick={() => onShowEdit(task)}
                    className="cursor-pointer hover:text-primary transition-colors"
                >
                    {task.title}
                </span>
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-2">
                    {assigneeLoading && <Loader2 size={12} className="animate-spin text-muted-foreground mr-1" />}
                    <UserSelector
                        selectedUser={selectedUser}
                        onSelect={onAssigneeChange}
                        minimal
                        disabled={task.status === 'DONE'}
                        placeholder="Assign..."
                    />
                    {!selectedUser && !assigneeLoading && (
                        <span className="text-xs italic text-gray-400">Unassigned</span>
                    )}
                </div>
            </TableCell>
            <TableCell>
                <div className={cn(
                    "flex items-center gap-2 text-sm",
                    task.dueDate && new Date(task.dueDate) < new Date() ? "text-red-500 font-medium" : "text-gray-600 dark:text-gray-400"
                )}>
                    <Calendar size={14} />
                    <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Set date'}</span>
                </div>
            </TableCell>
            <TableCell>
                <div className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition-colors",
                    priorityInfo.color
                )}>
                    <Flag size={10} fill={priorityInfo.iconColor} color={priorityInfo.iconColor} />
                    {priorityInfo.label}
                </div>
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-2">
                    <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: task.sectionColor || '#94A3B8' }}
                    />
                    <span className="text-sm">{task.sectionName}</span>
                </div>
            </TableCell>
            <TableCell className="text-xs text-gray-500">
                {new Date(task.createdAt).toLocaleDateString()}
            </TableCell>
        </TableRow>
    )
}
