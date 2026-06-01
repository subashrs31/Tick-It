"use client"

import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { KanbanColumn } from './kanban-column'
import { updateTaskOrder } from '@/lib/actions/tasks'
import { toast } from 'sonner'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Plus, X, Check, Loader2 } from 'lucide-react'
import { createSection } from '@/lib/actions/projects'

interface KanbanBoardProps {
    initialData: any
}

const PRESET_COLORS = [
    { name: 'Gray', value: '#94A3B8' },
    { name: 'Blue', value: '#3B82F6' },
    { name: 'Green', value: '#10B981' },
    { name: 'Yellow', value: '#F59E0B' },
    { name: 'Red', value: '#EF4444' },
    { name: 'Purple', value: '#8B5CF6' },
    { name: 'Pink', value: '#EC4899' },
]

export default function KanbanBoard({ initialData }: KanbanBoardProps) {
    const [sections, setSections] = useState(initialData.sections)
    const [isAddingSection, setIsAddingSection] = useState(false)
    const [newSectionName, setNewSectionName] = useState('')
    const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0].value)
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    // Sync state if initialData changes (e.g. from server revalidation)
    useEffect(() => {
        setSections(initialData.sections)
    }, [initialData])

    async function onSubmitSection(e: React.FormEvent) {
        e.preventDefault()
        if (!newSectionName.trim()) return

        setLoading(true)
        const formData = new FormData()
        formData.append('name', newSectionName)
        formData.append('projectId', initialData.id)
        formData.append('color', selectedColor)
        formData.append('order', sections.length.toString())

        try {
            await createSection(formData)
            toast.success("Section added")
            setNewSectionName('')
            setIsAddingSection(false)
        } catch (error) {
            toast.error("Failed to add section")
        } finally {
            setLoading(false)
        }
    }

    async function onDragEnd(result: any) {
        const { destination, source, draggableId } = result

        if (!destination) return

        if (
            destination.droppableId === source.droppableId &&
            destination.index === source.index
        ) {
            return
        }

        // Optimistic Update
        const sourceSectionIndex = sections.findIndex((s: any) => s.id === source.droppableId)
        const destSectionIndex = sections.findIndex((s: any) => s.id === destination.droppableId)

        const newSections = [...sections]
        const sourceSection = { ...newSections[sourceSectionIndex] }
        const destSection = { ...newSections[destSectionIndex] }

        const [movedTask] = sourceSection.tasks.splice(source.index, 1)

        // Optimistically update status
        const isDestDone = destSection.name.toLowerCase() === 'done'
        if (isDestDone) {
            movedTask.status = 'DONE'
        } else if (sourceSection.name.toLowerCase() === 'done') {
            movedTask.status = 'TODO'
        }

        // If moving to same column
        if (source.droppableId === destination.droppableId) {
            sourceSection.tasks.splice(destination.index, 0, movedTask)
            newSections[sourceSectionIndex] = sourceSection
        } else {
            // Moving to different column
            destSection.tasks.splice(destination.index, 0, movedTask)
            newSections[sourceSectionIndex] = sourceSection
            newSections[destSectionIndex] = destSection
        }

        setSections(newSections)

        // Server Mutation
        try {
            await updateTaskOrder(draggableId, destination.index, destination.droppableId, initialData.id)
            router.refresh()
            toast.success("Task updated")
        } catch (error) {
            toast.error("Failed to update task")
            setSections(initialData.sections) // Revert on error
        }
    }

    return (
        <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex h-full gap-6 overflow-x-auto pb-4">
                {sections.map((section: any) => (
                    <KanbanColumn
                        key={section.id}
                        section={section}
                        projectId={initialData.id}
                    />
                ))}

                <div className="w-80 flex-shrink-0">
                    {isAddingSection ? (
                        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 shadow-sm">
                            <form onSubmit={onSubmitSection} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                        Section Name
                                    </label>
                                    <input
                                        autoFocus
                                        value={newSectionName}
                                        onChange={(e) => setNewSectionName(e.target.value)}
                                        placeholder="e.g. Backlog, Testing..."
                                        className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                        Color
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {PRESET_COLORS.map((color) => (
                                            <button
                                                key={color.value}
                                                type="button"
                                                onClick={() => setSelectedColor(color.value)}
                                                className={`w-6 h-6 rounded-full transition-all ${selectedColor === color.value
                                                    ? 'ring-2 ring-offset-2 ring-primary scale-110'
                                                    : 'hover:scale-110'
                                                    }`}
                                                style={{ backgroundColor: color.value }}
                                                title={color.name}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 pt-2">
                                    <button
                                        type="submit"
                                        disabled={loading || !newSectionName.trim()}
                                        className="flex-1 bg-primary text-white text-sm font-medium h-9 rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                                    >
                                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                        Create
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingSection(false)}
                                        className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-all"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            </form>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsAddingSection(true)}
                            className="w-full h-12 border border-dashed border-gray-200 dark:border-gray-800 rounded-lg flex items-center justify-center gap-2 text-muted-foreground hover:border-primary hover:text-primary transition-all hover:bg-gray-50/50 dark:hover:bg-gray-900/50 group"
                        >
                            <Plus size={18} className="group-hover:rotate-90 transition-transform duration-200" />
                            <span className="font-medium text-sm">Add New Section</span>
                        </button>
                    )}
                </div>
            </div>
        </DragDropContext>
    )
}
