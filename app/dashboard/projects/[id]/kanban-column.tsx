"use client"

import { Droppable } from '@hello-pangea/dnd'
import { TaskCard } from './task-card'
import { Plus, Loader2, Trash2, Edit2, Check, X, Calendar as CalendarIcon, Flag, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useState, useRef, useEffect } from 'react';
import { createTask } from '@/lib/actions/tasks';
import { updateSection, deleteSection } from '@/lib/actions/projects';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UserSelector } from '@/components/dashboard/user-selector';
import { TagSelector } from '@/components/dashboard/tag-selector';
import { User } from '@prisma/client';

const PRIORITIES = [
    { label: 'Urgent', value: 'URGENT', color: 'bg-red-500', iconColor: 'text-red-500' },
    { label: 'High', value: 'HIGH', color: 'bg-orange-500', iconColor: 'text-orange-500' },
    { label: 'Normal', value: 'MEDIUM', color: 'bg-blue-500', iconColor: 'text-blue-500' },
    { label: 'Low', value: 'LOW', color: 'bg-green-500', iconColor: 'text-green-500' },
]

interface KanbanColumnProps {
    section: any
    projectId: string
}

export function KanbanColumn({ section, projectId }: KanbanColumnProps) {
    const [isAdding, setIsAdding] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(section.name);
    const [isDeleting, setIsDeleting] = useState(false);
    const [dueDate, setDueDate] = useState<Date | undefined>();
    const [priority, setPriority] = useState<string | undefined>();
    const [assigneeId, setAssigneeId] = useState<string | null>(null);
    const [selectedUser, setSelectedUser] = useState<Partial<User> | null>(null);
    const [tags, setTags] = useState<string[]>([]);
    const [isCollapsed, setIsCollapsed] = useState(false);

    async function handleQuickAdd(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (loading) return;

        const formData = new FormData(e.currentTarget);
        const title = formData.get('title') as string;

        if (!title.trim()) {
            toast.error('Task title is required');
            return;
        }

        setLoading(true);
        formData.append('projectId', projectId);
        formData.append('sectionId', section.id);
        if (priority) formData.append('priority', priority);
        if (dueDate) formData.append('dueDate', dueDate.toISOString());
        if (assigneeId) formData.append('assigneeId', assigneeId);
        if (tags.length > 0) formData.append('tags', tags.join(','));

        try {
            const result = await createTask(formData);
            if (result?.success) {
                toast.success('Task created');
                setIsAdding(false);
                e.currentTarget.reset();
                setDueDate(undefined);
                setPriority(undefined);
                setAssigneeId(null);
                setSelectedUser(null);
                setTags([]);
            } else {
                toast.error(result?.error || 'Failed to create task');
            }
        } catch (error) {
            toast.error('An error occurred while creating the task');
        } finally {
            setLoading(false);
        }
    }

    async function handleUpdateTitle() {
        if (!editTitle.trim() || editTitle === section.name) {
            setIsEditing(false);
            return;
        }

        const formData = new FormData();
        formData.append('sectionId', section.id);
        formData.append('name', editTitle);

        try {
            await updateSection(formData);
            toast.success('Section renamed');
            setIsEditing(false);
        } catch (error) {
            toast.error('Failed to rename section');
        }
    }

    async function handleDeleteSection() {
        if (!confirm('Are you sure you want to delete this section and all its tasks?')) return;

        setIsDeleting(true);
        try {
            await deleteSection(section.id);
            toast.success('Section deleted');
        } catch (error) {
            toast.error('Failed to delete section');
            setIsDeleting(false);
        }
    }

    if (isCollapsed) {
        return (
            <div
                className="flex-shrink-0 w-12 flex flex-col items-center py-4 h-full bg-gray-50/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-800 rounded-lg group/collapsed hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-all duration-300 cursor-pointer"
                onClick={() => setIsCollapsed(false)}
            >
                <div className="flex flex-col items-center gap-4 h-full w-full">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsCollapsed(false);
                        }}
                        className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors text-gray-400 hover:text-primary"
                        title="Expand section"
                    >
                        <ChevronsRight size={18} />
                    </button>

                    <div className="flex-1 flex flex-col items-center justify-start gap-3 mt-2 overflow-hidden">
                        <div
                            className="w-1.5 h-6 rounded-full flex-shrink-0"
                            style={{ backgroundColor: section.color || '#94A3B8' }}
                        />
                        <h3
                            className="font-bold text-gray-400 dark:text-gray-500 text-sm whitespace-nowrap uppercase tracking-widest transition-colors group-hover/collapsed:text-gray-600 dark:group-hover/collapsed:text-gray-300"
                            style={{ writingMode: 'vertical-rl' }}
                        >
                            {section.name}
                        </h3>
                    </div>

                    <div className="bg-gray-200 dark:bg-gray-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full text-gray-500">
                        {section.tasks.length}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="flex-shrink-0 w-80 flex flex-col h-full max-h-full transition-all duration-300">
            <div className="flex items-center justify-between p-2 mb-2 group/header bg-white/50 dark:bg-transparent rounded-lg">
                {isEditing ? (
                    <div className="flex items-center gap-1 w-full">
                        <input
                            autoFocus
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleUpdateTitle();
                                if (e.key === 'Escape') setIsEditing(false);
                            }}
                            onBlur={() => setIsEditing(false)}
                            className="flex-1 text-sm font-semibold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                            onMouseDown={(e) => {
                                e.preventDefault();
                                handleUpdateTitle();
                            }}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                        >
                            <Check size={14} />
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center gap-2 overflow-hidden">
                            <div
                                className="w-1.5 h-6 rounded-full flex-shrink-0"
                                style={{ backgroundColor: section.color || '#94A3B8' }}
                            />
                            <h3 className="font-semibold text-gray-700 dark:text-gray-200 text-sm truncate">
                                {section.name} <span className="text-gray-400 font-normal ml-1">{section.tasks.length}</span>
                            </h3>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover/header:opacity-100 transition-opacity">
                            <button
                                onClick={() => setIsCollapsed(true)}
                                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded transition-colors text-gray-400 hover:text-primary"
                                title="Collapse section"
                            >
                                <ChevronsLeft size={16} />
                            </button>
                            <button
                                onClick={() => setIsEditing(true)}
                                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded transition-colors text-gray-400 hover:text-primary"
                                title="Rename section"
                            >
                                <Edit2 size={14} />
                            </button>
                            <button
                                onClick={handleDeleteSection}
                                disabled={isDeleting}
                                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors text-gray-400 hover:text-red-600 disabled:opacity-50"
                                title="Delete section"
                            >
                                {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            </button>
                            <button
                                onClick={() => setIsAdding(true)}
                                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded transition-colors"
                                title="Add task"
                            >
                                <Plus size={16} className="text-gray-400 hover:text-primary" />
                            </button>
                        </div>
                    </>
                )}
            </div>

            <Droppable droppableId={section.id}>
                {(provided, snapshot) => (
                    <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className={cn(
                            "flex-1 overflow-y-auto min-h-[100px] rounded-lg p-2 transition-all duration-300",
                            snapshot.isDraggingOver ? 'bg-primary/5 ring-2 ring-primary/20' : 'bg-gray-100/50 dark:bg-gray-900/50'
                        )}
                    >
                        {section.tasks.map((task: any, index: number) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                index={index}
                                projectId={projectId}
                            />
                        ))}
                        {provided.placeholder}

                        {isAdding ? (
                            <form onSubmit={handleQuickAdd} className="mt-2 p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-primary/50 ring-1 ring-primary/10">
                                <input
                                    name="title"
                                    autoFocus
                                    placeholder="Task title..."
                                    className="w-full text-sm bg-transparent outline-none mb-3 font-medium placeholder:font-normal"
                                    disabled={loading}
                                />

                                <div className="mb-3">
                                    <TagSelector
                                        selectedTags={tags}
                                        onTagsChange={setTags}
                                        disabled={loading}
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1">
                                        {/* Priority Picker */}
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <button
                                                    type="button"
                                                    className={cn(
                                                        "p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors",
                                                        priority ? PRIORITIES.find(p => p.value === priority)?.iconColor : "text-gray-400"
                                                    )}
                                                    title="Set priority"
                                                >
                                                    <Flag size={14} strokeWidth={priority ? 3 : 2} />
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-40 p-1" align="start">
                                                <div className="flex flex-col">
                                                    {PRIORITIES.map((p) => (
                                                        <button
                                                            key={p.value}
                                                            type="button"
                                                            onClick={() => setPriority(p.value)}
                                                            className="flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                                                        >
                                                            <div className={cn("w-2 h-2 rounded-full", p.color)} />
                                                            {p.label}
                                                        </button>
                                                    ))}
                                                    <div className="h-px bg-gray-100 dark:bg-gray-800 my-1" />
                                                    <button
                                                        type="button"
                                                        onClick={() => setPriority(undefined)}
                                                        className="flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors text-red-500"
                                                    >
                                                        Clear Priority
                                                    </button>
                                                </div>
                                            </PopoverContent>
                                        </Popover>

                                        {/* Date Picker */}
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <button
                                                    type="button"
                                                    className={cn(
                                                        "p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1.5 text-[10px]",
                                                        dueDate ? "text-primary font-medium bg-primary/5" : "text-gray-400"
                                                    )}
                                                    title="Add due date"
                                                >
                                                    <CalendarIcon size={14} strokeWidth={dueDate ? 3 : 2} />
                                                    {dueDate && format(dueDate, 'MMM d')}
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    selected={dueDate}
                                                    onSelect={setDueDate}
                                                    initialFocus
                                                />
                                                <div className="p-2 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDueDate(undefined)}
                                                        className="text-[10px] text-red-500 hover:underline"
                                                    >
                                                        Clear Date
                                                    </button>
                                                </div>
                                            </PopoverContent>
                                        </Popover>

                                        {/* Assignee Picker */}
                                        <UserSelector
                                            minimal
                                            selectedUser={selectedUser}
                                            onSelect={(user) => {
                                                setSelectedUser(user)
                                                setAssigneeId(user?.id || null)
                                            }}
                                        />
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsAdding(false)}
                                            className="text-xs font-medium text-gray-500 hover:text-gray-700"
                                            disabled={loading}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="text-xs bg-primary text-white px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 disabled:opacity-50 hover:bg-primary/90 transition-colors"
                                            disabled={loading}
                                        >
                                            {loading && <Loader2 size={12} className="animate-spin" />}
                                            {loading ? 'Adding...' : 'Add'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        ) : (
                            <button
                                onClick={() => setIsAdding(true)}
                                className="w-full mt-2 flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-primary hover:bg-white dark:hover:bg-gray-800 p-2 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 transition-all group"
                            >
                                <Plus size={16} className="group-hover:rotate-90 transition-transform" />
                                <span className="font-medium">Add Task</span>
                            </button>
                        )}
                    </div>
                )}
            </Droppable>
        </div>
    )
}
