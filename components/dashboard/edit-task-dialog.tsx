"use client"

import { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2, Calendar as CalendarIcon, Flag, Trash2 } from 'lucide-react'
import { updateTask, deleteTask } from '@/lib/actions/tasks'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { UserSelector } from './user-selector'
import { TagSelector } from './tag-selector'

interface EditTaskDialogProps {
    task: any
    projectId: string
    open: boolean
    onOpenChange: (open: boolean) => void
}

const PRIORITIES = [
    { label: 'Urgent', value: 'URGENT', color: 'bg-red-500', iconColor: 'text-red-500' },
    { label: 'High', value: 'HIGH', color: 'bg-orange-500', iconColor: 'text-orange-500' },
    { label: 'Normal', value: 'MEDIUM', color: 'bg-blue-500', iconColor: 'text-blue-500' },
    { label: 'Low', value: 'LOW', color: 'bg-green-500', iconColor: 'text-green-500' },
]

export function EditTaskDialog({ task, projectId, open, onOpenChange }: EditTaskDialogProps) {
    const [loading, setLoading] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [title, setTitle] = useState(task.title)
    const [description, setDescription] = useState(task.description || '')
    const [priority, setPriority] = useState(task.priority)
    const [dueDate, setDueDate] = useState<Date | undefined>(task.dueDate ? new Date(task.dueDate) : undefined)
    const [assigneeId, setAssigneeId] = useState<string | null>(task.assigneeId || null)
    const [selectedUser, setSelectedUser] = useState<any>(task.assignee || null)
    const [tags, setTags] = useState<string[]>(task.tags || [])
    const router = useRouter()

    const isDone = task.status === 'DONE'

    async function handleUpdate(e: React.FormEvent) {
        e.preventDefault()
        if (loading || isDone) return

        if (!title.trim()) {
            toast.error('Title is required')
            return
        }

        setLoading(true)
        const formData = new FormData()
        formData.append('taskId', task.id)
        formData.append('projectId', projectId)
        formData.append('title', title)
        formData.append('description', description)
        formData.append('priority', priority)
        if (dueDate) formData.append('dueDate', dueDate.toISOString())
        else formData.append('dueDate', '') // Indicate clearing
        if (assigneeId) formData.append('assigneeId', assigneeId)
        else formData.append('assigneeId', '') // Indicate clearing
        formData.append('tags', tags.join(','))

        try {
            const result = await updateTask(formData) as any
            if (result.success) {
                toast.success('Task updated')
                router.refresh()
                onOpenChange(false)
            } else {
                toast.error(result.error || 'Failed to update task')
            }
        } catch (error) {
            toast.error('An error occurred')
        } finally {
            setLoading(false)
        }
    }

    async function handleDelete() {
        if (isDone) {
            toast.error('Cannot delete a completed task directly. Move it to another section first.')
            return
        }
        if (!confirm('Are you sure you want to delete this task?')) return

        setDeleting(true)
        try {
            const result = await deleteTask(task.id, projectId)
            if (result.success) {
                toast.success('Task deleted')
                router.refresh()
                onOpenChange(false)
            } else {
                toast.error('Failed to delete task')
            }
        } catch (error) {
            toast.error('An error occurred')
        } finally {
            setDeleting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <div className="flex items-center justify-between mr-8">
                        <div className="flex items-center gap-2">
                            <DialogTitle>Edit Task</DialogTitle>
                            {isDone && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                    Completed (Read-Only)
                                </span>
                            )}
                        </div>
                        {!isDone && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-gray-400 hover:text-red-600 transition-colors"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                            </Button>
                        )}
                    </div>
                </DialogHeader>

                <form onSubmit={handleUpdate} className="space-y-4 py-2">
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</label>
                        <input
                            autoFocus={!isDone}
                            readOnly={isDone}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Task title"
                            className={cn(
                                "w-full text-lg font-bold bg-transparent border-none outline-none focus:ring-0 placeholder:text-gray-300 dark:placeholder:text-gray-700",
                                isDone && "text-gray-400 cursor-default"
                            )}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Assignee</label>
                        <UserSelector
                            selectedUser={selectedUser}
                            disabled={isDone}
                            onSelect={(user) => {
                                setSelectedUser(user)
                                setAssigneeId(user?.id || null)
                            }}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tags</label>
                        <TagSelector
                            selectedTags={tags}
                            onTagsChange={setTags}
                            disabled={isDone}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</label>
                        <textarea
                            readOnly={isDone}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={isDone ? (description || "No description") : "Add more details..."}
                            className={cn(
                                "w-full min-h-[100px] text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md p-3 outline-none transition-all resize-none",
                                !isDone && "focus:ring-1 focus:ring-primary",
                                isDone && "text-gray-500 cursor-default"
                            )}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Priority</label>
                            <div className="flex flex-wrap gap-2 pt-1">
                                {PRIORITIES.map((p) => (
                                    <button
                                        key={p.value}
                                        type="button"
                                        disabled={isDone}
                                        onClick={() => setPriority(p.value)}
                                        className={cn(
                                            "flex items-center gap-2 px-3 py-1.5 text-xs rounded-full border transition-all",
                                            priority === p.value
                                                ? (isDone ? "border-gray-300 bg-gray-50 text-gray-400 font-bold" : "border-primary bg-primary/5 text-primary font-bold shadow-sm")
                                                : "border-gray-200 dark:border-gray-800 text-gray-500 hover:border-gray-300 dark:hover:border-gray-600",
                                            isDone && "cursor-default opacity-80"
                                        )}
                                    >
                                        <div className={cn("w-2 h-2 rounded-full", isDone && priority !== p.value ? "bg-gray-300" : p.color)} />
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Due Date</label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button
                                        type="button"
                                        disabled={isDone}
                                        className={cn(
                                            "w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-gray-200 dark:border-gray-800 transition-all",
                                            dueDate ? "text-primary font-semibold border-primary/50 bg-primary/5" : "text-gray-500",
                                            !isDone && "hover:bg-gray-50 dark:hover:bg-gray-900",
                                            isDone && "cursor-default opacity-80 border-gray-200 text-gray-400"
                                        )}
                                    >
                                        <CalendarIcon size={16} />
                                        {dueDate ? format(dueDate, 'PPP') : 'No date set'}
                                    </button>
                                </PopoverTrigger>
                                {!isDone && (
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={dueDate}
                                            onSelect={setDueDate}
                                            initialFocus
                                        />
                                        <div className="p-2 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setDueDate(undefined)}
                                                className="text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10"
                                            >
                                                Clear Date
                                            </Button>
                                        </div>
                                    </PopoverContent>
                                )}
                            </Popover>
                        </div>
                    </div>

                    <DialogFooter className="pt-4 border-t border-gray-100 dark:border-gray-800 gap-2">
                        <Button
                            type="button"
                            variant={isDone ? "default" : "ghost"}
                            className={isDone ? "w-full" : ""}
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            {isDone ? "Close" : "Cancel"}
                        </Button>
                        {!isDone && (
                            <Button
                                type="submit"
                                disabled={loading}
                                className="bg-primary hover:bg-primary/90 min-w-[100px]"
                            >
                                {loading && <Loader2 size={14} className="animate-spin mr-2" />}
                                Save Changes
                            </Button>
                        )}
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
