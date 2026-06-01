"use client"

import { useState } from 'react'
import { createProject } from '@/lib/actions/projects'
import { Plus, Loader2 } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { useRouter } from 'next/navigation'

import { toast } from 'sonner'

export function CreateProjectDialog({ teamId, children }: { teamId?: string, children?: React.ReactNode }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function action(formData: FormData) {
        setLoading(true)
        try {
            const result = await createProject(formData)
            if (result?.error) {
                toast.error(result.error)
            } else if (result?.success) {
                setOpen(false)
                router.push(`/dashboard/projects/${result.projectId}`)
            }
        } catch (err) {
            toast.error('An unexpected error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
                {children || (
                    <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 font-medium">
                        <Plus size={18} />
                        New Project
                    </button>
                )}
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm" />
                <Dialog.Content className="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[450px] translate-x-[-50%] translate-y-[-50%] rounded-md bg-white dark:bg-gray-900 p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none z-50 border dark:border-gray-800">
                    <Dialog.Title className="text-xl font-bold mb-4">Create New Project</Dialog.Title>
                    <form action={action} className="space-y-4">
                        <input type="hidden" name="teamId" value={teamId} />
                        <div>
                            <label className="block text-sm font-medium mb-1">Project Name</label>
                            <input
                                name="name"
                                required
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
                                placeholder="Marketing Campaign Q1"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Description</label>
                            <textarea
                                name="description"
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
                                placeholder="Goal of this project..."
                                rows={3}
                            />
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md dark:text-gray-300 dark:hover:bg-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-3 py-2 text-sm bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                            >
                                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                {loading ? 'Creating...' : 'Create Project'}
                            </button>
                        </div>
                    </form>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    )
}
