"use client"

import { useState } from 'react'
import { MoreHorizontal, Pencil, Trash, Loader2, Copy, Archive, ArrowRightLeft, Check, Search } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { updateProject, deleteProject, moveProject, archiveProject, duplicateProject } from '@/lib/actions/projects'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from '@/lib/utils'

interface ProjectActionsProps {
    project: {
        id: string
        name: string
        teamId: string
    }
    teamSpaces: {
        id: string
        name: string
    }[]
}

export function ProjectActions({ project, teamSpaces }: ProjectActionsProps) {
    const [isRenameOpen, setIsRenameOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [isMoveOpen, setIsMoveOpen] = useState(false)
    const [selectedTeamId, setSelectedTeamId] = useState(project.teamId)
    const [isTeamPopoverOpen, setIsTeamPopoverOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function onRename(formData: FormData) {
        setLoading(true)
        try {
            const result = await updateProject(formData)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project renamed')
                setIsRenameOpen(false)
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to rename project')
        } finally {
            setLoading(false)
        }
    }

    async function onDelete() {
        setLoading(true)
        try {
            const result = await deleteProject(project.id)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project deleted')
                setIsDeleteOpen(false)
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to delete project')
        } finally {
            setLoading(false)
        }
    }

    async function onMove() {
        if (selectedTeamId === project.teamId) {
            toast.error('Please select a different TeamSpace to move')
            return
        }
        setLoading(true)
        try {
            const result = await moveProject(project.id, selectedTeamId)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project moved')
                setIsMoveOpen(false)
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to move project')
        } finally {
            setLoading(false)
        }
    }

    async function onDuplicate() {
        setLoading(true)
        try {
            const result = await duplicateProject(project.id)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project duplicated')
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to duplicate project')
        } finally {
            setLoading(false)
        }
    }

    async function onArchive() {
        setLoading(true)
        try {
            const result = await archiveProject(project.id, true)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Project archived')
                router.refresh()
            }
        } catch (err) {
            toast.error('Failed to archive project')
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-all ml-auto">
                        <MoreHorizontal size={14} className="text-gray-500" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => setIsRenameOpen(true)} className="gap-2 text-sm">
                        <Pencil size={14} />
                        Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onDuplicate} disabled={loading} className="gap-2 text-sm font-medium">
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
                        Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setIsMoveOpen(true)} className="gap-2 text-sm">
                        <ArrowRightLeft size={14} />
                        Move to TeamSpace
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onArchive} disabled={loading} className="gap-2 text-sm text-amber-600 focus:text-amber-600 dark:text-amber-400 dark:focus:text-amber-400">
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
                        Archive
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => setIsDeleteOpen(true)}
                        className="gap-2 text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400 text-sm"
                    >
                        <Trash size={14} />
                        Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Rename Dialog */}
            <Dialog open={isRenameOpen} onOpenChange={setIsRenameOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Rename Project</DialogTitle>
                    </DialogHeader>
                    <form action={onRename} className="space-y-4 pt-4">
                        <input type="hidden" name="projectId" value={project.id} />
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Project Name</label>
                            <input
                                name="name"
                                defaultValue={project.name}
                                required
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-900 dark:border-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="Enter project name"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsRenameOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Move Dialog */}
            <Dialog open={isMoveOpen} onOpenChange={setIsMoveOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Move Project</DialogTitle>
                        <DialogDescription>
                            Select a TeamSpace to move <strong>{project.name}</strong> into.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Select TeamSpace</label>
                            <Popover open={isTeamPopoverOpen} onOpenChange={setIsTeamPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={isTeamPopoverOpen}
                                        className="w-full justify-between"
                                    >
                                        <span className="truncate">
                                            {selectedTeamId
                                                ? teamSpaces.find((ts) => ts.id === selectedTeamId)?.name
                                                : "Select TeamSpace..."}
                                        </span>
                                        <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[350px] p-0" align="start">
                                    <Command>
                                        <CommandInput placeholder="Search TeamSpace..." />
                                        <CommandEmpty>No TeamSpace found.</CommandEmpty>
                                        <CommandGroup>
                                            {teamSpaces.map((ts) => (
                                                <CommandItem
                                                    key={ts.id}
                                                    value={ts.name}
                                                    onSelect={() => {
                                                        setSelectedTeamId(ts.id)
                                                        setIsTeamPopoverOpen(false)
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            selectedTeamId === ts.id ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {ts.name}
                                                    {ts.id === project.teamId && (
                                                        <span className="ml-2 text-[10px] text-muted-foreground">(Current)</span>
                                                    )}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsMoveOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={onMove}
                            disabled={loading || selectedTeamId === project.teamId}
                        >
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Move Project
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Project</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-gray-500">
                            Are you sure you want to delete <strong>{project.name}</strong>? This action cannot be undone and will delete all tasks and data associated with this project.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={onDelete}
                            disabled={loading}
                        >
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete Project
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
