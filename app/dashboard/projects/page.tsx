import Link from 'next/link'
import { getProjects } from '@/lib/actions/projects'
import { cn } from '@/lib/utils'
import { ProjectGrid } from '@/components/dashboard/projects/project-grid'
import { CreateProjectDialog } from './create-project-dialog'

export default async function ProjectsPage() {
    // Fetch all projects (including archived)
    const allProjects = await getProjects(undefined, true)

    // Server-side filtering
    const activeProjects = allProjects.filter((p: any) => !p.archived)
    const archivedProjects = allProjects.filter((p: any) => p.archived)

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-end mb-4">
                <DialogTriggerButton />
            </div>

            <ProjectGrid
                initialProjects={activeProjects}
                archivedProjects={archivedProjects}
            />
        </div>
    )
}

function DialogTriggerButton() {
    return <CreateProjectDialog />
}
