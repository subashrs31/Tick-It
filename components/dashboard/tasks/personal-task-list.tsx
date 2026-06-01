'use client'

import { useState } from 'react'
import { Plus, Check, Loader2, Trash2 } from 'lucide-react'
import { createPersonalTask, togglePersonalTask, deletePersonalTask } from '@/lib/actions/personal-tasks'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'

export function PersonalTaskList({ tasks }: { tasks: any[] }) {
    const [newItem, setNewItem] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handleAdd(e: React.FormEvent) {
        e.preventDefault()
        if (!newItem.trim()) return

        setLoading(true)
        try {
            await createPersonalTask(newItem)
            setNewItem('')
            router.refresh()
            toast.success('Task added')
        } catch (error) {
            toast.error('Failed to add task')
        } finally {
            setLoading(false)
        }
    }

    async function handleToggle(id: string, completed: boolean) {
        try {
            await togglePersonalTask(id, completed)
            router.refresh()
        } catch (error) {
            toast.error('Failed to update task')
        }
    }

    async function handleDelete(id: string) {
        try {
            await deletePersonalTask(id)
            router.refresh()
            toast.success('Task deleted')
        } catch (error) {
            toast.error('Failed to delete task')
        }
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <form onSubmit={handleAdd} className="flex gap-2">
                <input
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    placeholder="Add a new personal task..."
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={loading || !newItem.trim()}
                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                </button>
            </form>

            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                {tasks.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground">
                        Your personal list is empty. Add a task to get started!
                    </div>
                ) : (
                    tasks.map(task => (
                        <div key={task.id} className="p-4 flex items-center gap-3 group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                            <button
                                onClick={() => handleToggle(task.id, !task.completed)}
                                className={cn(
                                    "w-5 h-5 rounded-full border flex items-center justify-center transition-colors",
                                    task.completed
                                        ? "bg-emerald-500 border-emerald-500 text-white"
                                        : "border-gray-300 dark:border-gray-600 hover:border-emerald-500"
                                )}
                            >
                                {task.completed && <Check size={12} />}
                            </button>
                            <span className={cn(
                                "flex-1 text-sm font-medium transition-colors",
                                task.completed ? "text-gray-400 line-through" : "text-gray-700 dark:text-gray-200"
                            )}>
                                {task.title}
                            </span>
                            <button
                                onClick={() => handleDelete(task.id)}
                                className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
