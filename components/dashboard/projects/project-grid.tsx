"use client"

import { useState } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Archive, RefreshCw, CheckSquare, Trash2, Undo2 } from 'lucide-react'
import { bulkArchiveProjects } from '@/lib/actions/projects'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface ProjectGridProps {
    initialProjects: any[]
    archivedProjects: any[]
}

export function ProjectGrid({ initialProjects, archivedProjects }: ProjectGridProps) {
    const [view, setView] = useState<'active' | 'archived'>('active')
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    const projects = view === 'active' ? initialProjects : archivedProjects

    const toggleSelection = (id: string, e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
        )
    }

    const handleBulkAction = async () => {
        if (selectedIds.length === 0) return

        setLoading(true)
        const isArchiving = view === 'active'

        try {
            await bulkArchiveProjects(selectedIds, isArchiving)
            toast.success(isArchiving ? 'Projects archived' : 'Projects restored')
            setSelectedIds([])
            router.refresh()
        } catch (error) {
            toast.error('Failed to update projects')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <h1 className="text-3xl font-bold tracking-tight">
                        {view === 'active' ? 'Projects' : 'Archived Projects'}
                    </h1>
                    {view === 'active' && (
                        <button
                            onClick={() => setView('archived')}
                            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                        >
                            <Archive size={14} />
                            View Archived
                        </button>
                    )}
                    {view === 'archived' && (
                        <button
                            onClick={() => setView('active')}
                            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
                        >
                            <Undo2 size={14} />
                            Back to Projects
                        </button>
                    )}
                </div>

                {selectedIds.length > 0 && (
                    <button
                        onClick={handleBulkAction}
                        disabled={loading}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors text-white",
                            view === 'active'
                                ? "bg-red-500 hover:bg-red-600"
                                : "bg-emerald-500 hover:bg-emerald-600"
                        )}
                    >
                        {view === 'active' ? <Archive size={16} /> : <RefreshCw size={16} />}
                        {view === 'active' ? 'Archive Selected' : 'Restore Selected'} ({selectedIds.length})
                    </button>
                )}
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {projects.map((project: any) => (
                    <div
                        key={project.id}
                        className="relative group"
                    >
                        <Link
                            href={`/dashboard/projects/${project.id}`}
                            className="block"
                        >
                            <div className={cn(
                                "aspect-square flex flex-col p-6 bg-white dark:bg-gray-900 border rounded-lg transition-all relative overflow-hidden",
                                selectedIds.includes(project.id)
                                    ? "border-primary ring-1 ring-primary shadow-md"
                                    : "border-gray-200 dark:border-gray-800 hover:border-primary hover:shadow-md"
                            )}>

                                {/* Color Strip */}
                                <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: project.color || '#10B981' }} />

                                <div className="flex items-center gap-3 mb-4 pl-2">
                                    <div className={cn(
                                        "w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm",
                                        !project.color && "bg-primary"
                                    )} style={{ backgroundColor: project.color }}>
                                        {project.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-[10px] font-medium text-gray-500 uppercase tracking-wide">
                                        {project.team.name}
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold group-hover:text-primary transition-colors mb-2 pl-2 line-clamp-1">
                                    {project.name}
                                </h3>

                                <p className="text-sm text-muted-foreground pl-2 line-clamp-3 flex-1">
                                    {project.description || "No description provided."}
                                </p>

                                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 pl-2 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-600 dark:text-gray-300 overflow-hidden" title={project.owner?.name}>
                                            {project.owner?.name?.charAt(0).toUpperCase() || '?'}
                                        </div>
                                        <span className="text-xs text-muted-foreground truncate max-w-[80px]">
                                            {project.owner?.name}
                                        </span>
                                    </div>
                                    <div className="text-xs font-medium text-gray-500">
                                        {project._count.tasks} tasks
                                    </div>
                                </div>
                            </div>
                        </Link>

                        {/* Checkbox Overlay */}
                        <button
                            onClick={(e) => toggleSelection(project.id, e)}
                            className={cn(
                                "absolute top-4 right-4 p-1 rounded-sm transition-all z-10",
                                selectedIds.includes(project.id)
                                    ? "bg-primary text-white opacity-100"
                                    : "bg-gray-100 dark:bg-gray-800 text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-700"
                            )}
                        >
                            <CheckSquare size={18} />
                        </button>
                    </div>
                ))}

                {projects.length === 0 && (
                    <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                        {view === 'active'
                            ? "No active projects found. Create your first one!"
                            : "No archived projects."}
                    </div>
                )}
            </div>
        </div>
    )
}
