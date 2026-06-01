"use client"

import { useState, useEffect } from 'react'
import { Archive, Loader2, RefreshCw, X } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { getArchivedProjects, archiveProject } from '@/lib/actions/projects'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface ArchivedProjectsDialogProps {
    teamId: string
    children: React.ReactNode
}

export function ArchivedProjectsDialog({ teamId, children }: ArchivedProjectsDialogProps) {
    const [open, setOpen] = useState(false)
    const [projects, setProjects] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [actionLoading, setActionLoading] = useState<string | null>(null)
    const router = useRouter()

    async function fetchArchived() {
        if (!teamId) return
        setLoading(true)
        try {
            const data = await getArchivedProjects(teamId)
            setProjects(data)
        } catch (err) {
            toast.error('Failed to load archived projects')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (open) {
            fetchArchived()
        }
    }, [open, teamId])

    async function onUnarchive(projectId: string) {
        setActionLoading(projectId)
        try {
            const result = await archiveProject(projectId, false)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project unarchived')
                setProjects(prev => prev.filter(p => p.id !== projectId))
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to unarchive project')
        } finally {
            setActionLoading(null)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Archive className="h-5 w-5" />
                        Archived Projects
                    </DialogTitle>
                </DialogHeader>
                <div className="py-4">
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : projects.length === 0 ? (
                        <div className="text-center py-8 text-sm text-muted-foreground">
                            No archived projects found.
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                            {projects.map((project) => (
                                <div
                                    key={project.id}
                                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <div
                                            className="w-2 h-2 rounded-full"
                                            style={{ backgroundColor: project.color || '#10B981' }}
                                        />
                                        <span className="text-sm font-medium">{project.name}</span>
                                    </div>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                                        onClick={() => onUnarchive(project.id)}
                                        disabled={!!actionLoading}
                                        title="Unarchive"
                                    >
                                        {actionLoading === project.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <RefreshCw className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
