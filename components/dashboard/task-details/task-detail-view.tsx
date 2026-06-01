"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    Clock,
    Flag,
    Link,
    Loader2,
    MoreHorizontal,
    Paperclip,
    Plus,
    Send,
    Trash2,
    X
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { TagSelector } from "@/components/dashboard/tag-selector"
import { UserSelector } from "@/components/dashboard/user-selector"

import { updateTask, updateTaskStatus, deleteTask, markTaskAsDone, unmarkTaskAsDone, createComment } from "@/lib/actions/tasks"
import { uploadAttachment, deleteAttachment } from "@/lib/actions/attachments"

// Helper for status colors
const getStatusColor = (status: string) => {
    switch (status) {
        case 'DONE': return 'bg-emerald-500 text-white hover:bg-emerald-600'
        case 'IN_PROGRESS': return 'bg-blue-500 text-white hover:bg-blue-600'
        case 'REVIEW': return 'bg-purple-500 text-white hover:bg-purple-600'
        default: return 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-300'
    }
}

const PRIORITIES = [
    { label: 'Urgent', value: 'URGENT', color: 'bg-red-500', iconColor: 'text-red-500' },
    { label: 'High', value: 'HIGH', color: 'bg-orange-500', iconColor: 'text-orange-500' },
    { label: 'Normal', value: 'MEDIUM', color: 'bg-blue-500', iconColor: 'text-blue-500' },
    { label: 'Low', value: 'LOW', color: 'bg-green-500', iconColor: 'text-green-500' },
]

export function TaskDetailView({ task, projectId }: { task: any, projectId: string }) {
    const router = useRouter()

    // Local state for optimistic updates
    const [title, setTitle] = useState(task.title)
    const [description, setDescription] = useState(task.description || "")
    const [dueDate, setDueDate] = useState<Date | undefined>(task.dueDate ? new Date(task.dueDate) : undefined)
    const [priority, setPriority] = useState(task.priority)
    const [tags, setTags] = useState<string[]>(task.tags || [])
    const [assignee, setAssignee] = useState(task.assignee)
    const [status, setStatus] = useState(task.status)
    const [attachments, setAttachments] = useState(task.attachments || [])
    const [comments, setComments] = useState(task.comments || [])

    // Loading states
    const [isSaving, setIsSaving] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [commentContent, setCommentContent] = useState("")
    const [isCommentSending, setIsCommentSending] = useState(false)

    // Handlers
    async function handleSaveChanges() {
        setIsSaving(true)
        const formData = new FormData()
        formData.append('taskId', task.id)
        formData.append('projectId', projectId)

        formData.append('title', title)
        formData.append('description', description)
        if (dueDate) formData.append('dueDate', dueDate.toISOString())
        else formData.append('dueDate', '')

        formData.append('priority', priority)
        formData.append('assigneeId', assignee?.id || '')
        formData.append('tags', tags.join(','))

        try {
            const result = await updateTask(formData)
            if (result.success) {
                toast.success('Changes saved')
                router.refresh()
            } else {
                toast.error('Failed to save')
            }
        } catch (error) {
            toast.error('Error saving changes')
        } finally {
            setIsSaving(false)
        }
    }

    async function handleStatusChange(newStatus: string) {
        setStatus(newStatus)
        try {
            if (newStatus === 'DONE') {
                await markTaskAsDone(task.id, projectId)
            } else if (status === 'DONE' && newStatus !== 'DONE') {
                await unmarkTaskAsDone(task.id, projectId)
                // If switching from done to something else, unmark handles status reset to TODO, so we might need extra call if we want specific status
                if (newStatus !== 'TODO') await updateTaskStatus(task.id, newStatus)
            } else {
                await updateTaskStatus(task.id, newStatus)
            }
            toast.success('Status updated')
            router.refresh()
        } catch (error) {
            toast.error('Failed to update status')
        }
    }

    async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
        if (!e.target.files?.length) return

        setIsUploading(true)
        const file = e.target.files[0]
        const formData = new FormData()
        formData.append('file', file)
        formData.append('taskId', task.id)
        formData.append('uploaderId', task.creatorId) // Using creator as uploader for now if no auth context

        try {
            const result = await uploadAttachment(formData)
            if (result.success) {
                setAttachments([...attachments, result.attachment])
                toast.success('File uploaded')
                router.refresh()
            } else {
                toast.error('Upload failed')
            }
        } catch (error) {
            toast.error('Error uploading file')
        } finally {
            setIsUploading(false)
        }
    }

    async function handleDeleteAttachment(id: string) {
        if (!confirm('Delete this attachment?')) return

        const newAttachments = attachments.filter((a: any) => a.id !== id)
        setAttachments(newAttachments)

        try {
            await deleteAttachment(id)
            toast.success('Attachment deleted')
            router.refresh()
        } catch (error) {
            toast.error('Failed to delete')
        }
    }

    async function handlePostComment(e: React.FormEvent) {
        e.preventDefault()
        if (!commentContent.trim()) return

        setIsCommentSending(true)
        try {
            const result = await createComment(task.id, commentContent, projectId)
            if (result.success) {
                setComments([result.comment, ...comments])
                setCommentContent("")
                toast.success('Comment posted')
                router.refresh()
            } else {
                toast.error('Failed to post comment')
            }
        } catch (error) {
            toast.error('Error posting comment')
        } finally {
            setIsCommentSending(false)
        }
    }

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-950">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.back()}
                        className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                    >
                        <ChevronLeft size={16} className="mr-1" />
                        Back
                    </Button>
                    <div className="h-6 w-px bg-gray-200 dark:bg-gray-800" />

                    {/* Status Dropdown */}
                    <div className="flex items-center gap-2">
                        <Button
                            variant="default"
                            size="sm"
                            className={cn("h-8 px-3 text-xs font-semibold transition-all", status === 'DONE' ? "bg-emerald-500 hover:bg-emerald-600" : "bg-white border border-gray-200 text-gray-700 hover:border-gray-300 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-200")}
                            onClick={() => handleStatusChange(status === 'DONE' ? 'TODO' : 'DONE')}
                        >
                            {status === 'DONE' ? <CheckCircle2 size={14} className="mr-1.5" /> : <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-400 mr-2" />}
                            {status === 'DONE' ? 'Completed' : 'Mark Complete'}
                        </Button>

                        {/* Save Button */}
                        <Button
                            variant="default"
                            size="sm"
                            disabled={isSaving}
                            className="h-8 px-4 bg-primary text-white hover:bg-primary/90 text-xs font-semibold ml-2"
                            onClick={handleSaveChanges}
                        >
                            {isSaving ? <Loader2 size={14} className="animate-spin mr-1.5" /> : null}
                            Save Changes
                        </Button>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Actions */}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400">
                        <Link size={16} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400">
                        <MoreHorizontal size={16} />
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex">
                {/* Main Content */}
                <div className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto w-full scrollbar-thin">
                    <div className="space-y-8">
                        {/* Title */}
                        <textarea
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            // onBlur removed for manual save
                            className="w-full text-4xl font-bold bg-transparent border-none outline-none resize-none placeholder:text-gray-300 dark:placeholder:text-gray-700 text-gray-900 dark:text-gray-100"
                            placeholder="Task title"
                            rows={1}
                            style={{ minHeight: '60px' }}
                        />

                        {/* Property Grid */}
                        <div className="grid grid-cols-[120px_1fr] gap-y-4 gap-x-8 items-center text-sm">
                            {/* Assignee */}
                            <div className="text-gray-500 dark:text-gray-400">Assignee</div>
                            <div className="flex items-center gap-2">
                                <UserSelector
                                    selectedUser={assignee}
                                    onSelect={setAssignee} // Manual save
                                />
                            </div>

                            {/* Due Date */}
                            <div className="text-gray-500 dark:text-gray-400">Due Date</div>
                            <div className="flex items-center gap-2">
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button className={cn(
                                            "flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors text-sm",
                                            dueDate ? "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400" : "hover:bg-gray-100 text-gray-500 dark:hover:bg-gray-800"
                                        )}>
                                            <Calendar size={16} />
                                            {dueDate ? format(dueDate, 'MMM d, yyyy') : <span>No due date</span>}
                                        </button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <CalendarComponent
                                            mode="single"
                                            selected={dueDate}
                                            onSelect={setDueDate} // Manual save
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Priority */}
                            <div className="text-gray-500 dark:text-gray-400">Priority</div>
                            <div>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <button className={cn(
                                            "flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors text-sm",
                                            PRIORITIES.find(p => p.value === priority)?.color.replace('bg-', 'text-').replace('500', '600') || "text-gray-500 hover:bg-gray-100"
                                        )}>
                                            <Flag size={16} className={cn(
                                                PRIORITIES.find(p => p.value === priority)?.iconColor
                                            )} />
                                            {PRIORITIES.find(p => p.value === priority)?.label || 'None'}
                                        </button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-40 p-1" align="start">
                                        {PRIORITIES.map(p => (
                                            <button
                                                key={p.value}
                                                onClick={() => setPriority(p.value)} // Manual save
                                                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-xs"
                                            >
                                                <div className={cn("w-2 h-2 rounded-full", p.color)} />
                                                {p.label}
                                            </button>
                                        ))}
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Tags */}
                            <div className="text-gray-500 dark:text-gray-400">Tags</div>
                            <TagSelector
                                selectedTags={tags}
                                onTagsChange={setTags} // Manual save
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Description</h3>
                            <div className="relative min-h-[150px] p-4 rounded-lg bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors group">
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    // onBlur removed for manual save
                                    className="w-full h-full min-h-[150px] bg-transparent border-none outline-none resize-none text-sm leading-relaxed"
                                    placeholder="Add a description..."
                                />
                            </div>
                        </div>

                        {/* Attachments */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <Paperclip size={18} />
                                Attachments
                            </h3>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {attachments.map((file: any) => (
                                    <div key={file.id} className="relative group bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 flex items-center gap-3 overflow-hidden hover:shadow-md transition-all">
                                        <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center text-gray-500 font-bold uppercase text-xs flex-shrink-0">
                                            {file.type.split('/')[1] || 'FILE'}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <a href={file.url} target="_blank" rel="noopener noreferrer" className="block text-sm font-medium truncate hover:underline text-primary">
                                                {file.name}
                                            </a>
                                            <div className="text-[10px] text-gray-400">
                                                {(file.size / 1024).toFixed(0)} KB • {format(new Date(file.createdAt), 'MMM d')}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteAttachment(file.id)}
                                            className="absolute top-1 right-1 p-1 bg-white/80 dark:bg-gray-800/80 rounded-full opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}

                                <label className="flex flex-col items-center justify-center h-20 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all">
                                    <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
                                    {isUploading ? (
                                        <Loader2 size={20} className="animate-spin text-primary" />
                                    ) : (
                                        <>
                                            <Plus size={20} className="text-gray-400 mb-1" />
                                            <span className="text-[10px] text-gray-500 font-medium">Add File</span>
                                        </>
                                    )}
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar (Comments) */}
                <div className="w-[350px] bg-gray-50/50 dark:bg-gray-900/30 border-l border-gray-100 dark:border-gray-800 flex flex-col">
                    <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                        <h3 className="font-semibold text-sm">Activity</h3>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-6">
                        {comments.length === 0 && (
                            <div className="text-center py-10 text-gray-400 text-sm italic">
                                No activity yet.
                            </div>
                        )}
                        {comments.map((comment: any) => (
                            <div key={comment.id} className="flex gap-3">
                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                                    {comment.user?.name?.[0] || 'U'}
                                </div>
                                <div className="flex-1 space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                                            {comment.user?.name || 'Unknown'}
                                        </span>
                                        <span className="text-[10px] text-gray-400">
                                            {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-100 dark:border-gray-700">
                                        {comment.content}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
                        <form onSubmit={handlePostComment} className="relative">
                            <textarea
                                value={commentContent}
                                onChange={(e) => setCommentContent(e.target.value)}
                                placeholder="Write a comment..."
                                className="w-full min-h-[60px] p-3 pr-12 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm outline-none focus:ring-1 focus:ring-primary resize-none"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault()
                                        handlePostComment(e)
                                    }
                                }}
                            />
                            <div className="absolute bottom-3 right-3 flex items-center justify-center">
                                <Button
                                    type="submit"
                                    size="icon"
                                    disabled={!commentContent.trim() || isCommentSending}
                                    className="h-8 w-8 rounded-full flex items-center justify-center"
                                >
                                    {isCommentSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    )
}
