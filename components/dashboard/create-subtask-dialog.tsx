"use client"

import { useState } from 'react'
import { Plus, Loader2, Calendar as CalendarIcon, Flag, X } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { createTask } from '@/lib/actions/tasks'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { UserSelector } from './user-selector'
import { User } from '@prisma/client'

const PRIORITIES = [
    { label: 'Urgent', value: 'URGENT', color: 'bg-red-500', iconColor: 'text-red-500' },
    { label: 'High', value: 'HIGH', color: 'bg-orange-500', iconColor: 'text-orange-500' },
    { label: 'Normal', value: 'MEDIUM', color: 'bg-blue-500', iconColor: 'text-blue-500' },
    { label: 'Low', value: 'LOW', color: 'bg-green-500', iconColor: 'text-green-500' },
]

interface CreateSubtaskDialogProps {
    parentTask: {
        id: string
        title: string
    }
    projectId: string
    sectionId?: string
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function CreateSubtaskDialog({ parentTask, projectId, sectionId, open, onOpenChange }: CreateSubtaskDialogProps) {
    const [loading, setLoading] = useState(false)
    const [dueDate, setDueDate] = useState<Date | undefined>()
    const [priority, setPriority] = useState<string>('MEDIUM')
    const [assigneeId, setAssigneeId] = useState<string | null>(null)
    const [selectedUser, setSelectedUser] = useState<Partial<User> | null>(null)
    const router = useRouter()

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        const title = formData.get('title') as string

        if (!title.trim()) {
            toast.error('Sub-task title is required')
            return
        }

        setLoading(true)
        formData.append('projectId', projectId)
        if (sectionId) formData.append('sectionId', sectionId)
        formData.append('parentTaskId', parentTask.id)
        formData.append('priority', priority)
        if (dueDate) formData.append('dueDate', dueDate.toISOString())
        if (assigneeId) formData.append('assigneeId', assigneeId)

        try {
            const result = await createTask(formData)
            if (result.success) {
                toast.success('Sub-task created')
                router.refresh()
                onOpenChange(false)
                e.currentTarget.reset()
                setDueDate(undefined)
                setPriority('MEDIUM')
                setAssigneeId(null)
                setSelectedUser(null)
            } else {
                toast.error(result.error || 'Failed to create sub-task')
            }
        } catch (err) {
            toast.error('An error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Add Sub-task to "{parentTask.title}"</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Title</label>
                        <input
                            name="title"
                            required
                            autoFocus
                            placeholder="What needs to be done?"
                            className="w-full px-3 py-2 border rounded-md dark:bg-gray-900 dark:border-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>


                    <div className="space-y-2">
                        <label className="text-sm font-medium">Description (Optional)</label>
                        <textarea
                            name="description"
                            placeholder="Add more details..."
                            rows={3}
                            className="w-full px-3 py-2 border rounded-md dark:bg-gray-900 dark:border-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm resize-none"
                        />
                    </div>

                    <div className="flex flex-wrap gap-4">
                        <div className="space-y-2 flex-1 min-w-[120px]">
                            <label className="text-sm font-medium block">Priority</label>
                            <div className="flex flex-wrap gap-2">
                                {PRIORITIES.map((p) => (
                                    <button
                                        key={p.value}
                                        type="button"
                                        onClick={() => setPriority(p.value)}
                                        className={cn(
                                            "px-2 py-1 rounded text-[10px] font-bold uppercase transition-all border",
                                            priority === p.value
                                                ? cn(p.color, "text-white border-transparent shadow-sm")
                                                : "bg-transparent border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"
                                        )}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium block">Due Date</label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-[180px] justify-start text-left font-normal h-9",
                                            !dueDate && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={dueDate}
                                        onSelect={setDueDate}
                                        initialFocus
                                    />
                                    {dueDate && (
                                        <div className="p-2 border-t flex justify-end">
                                            <Button variant="ghost" size="sm" onClick={() => setDueDate(undefined)} className="h-7 text-xs text-red-500">
                                                Clear
                                            </Button>
                                        </div>
                                    )}
                                </PopoverContent>
                            </Popover>

                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-medium block">Assignee</label>
                                <UserSelector
                                    minimal
                                    selectedUser={selectedUser}
                                    onSelect={(user) => {
                                        setSelectedUser(user)
                                        setAssigneeId(user?.id || null)
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Sub-task
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
