import { getProjectById } from '@/lib/actions/projects'
import KanbanBoard from './kanban-board'
import ListView from './list-view'
import TableView from './table-view'
import CalendarView from './calendar-view'
import GanttView from './gantt-view'
import { notFound } from 'next/navigation'
import { AITaskSuggester } from './ai-suggester'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProjectRealtimeSync } from '@/components/dashboard/project-realtime-sync'

export default async function ProjectPage({ params }: { params: { id: string } }) {
    const project = await getProjectById(params.id)

    if (!project) notFound()

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col">
            <ProjectRealtimeSync projectId={project.id} />
            <div className="mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-3">
                            <div
                                className="w-4 h-4 rounded-full"
                                style={{ backgroundColor: project.color || '#10B981' }}
                            />
                            {project.name}
                            <span className="text-xs font-normal text-muted-foreground bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full ml-2">
                                {project.team.name}
                            </span>
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            {project.description} • Owned by {project.owner.name}
                        </p>
                    </div>
                    <div className="flex items-center gap-4">
                        <AITaskSuggester
                            projectId={project.id}
                            description={project.description || project.name}
                            firstSectionId={project.sections[0]?.id}
                        />
                    </div>
                </div>
            </div>

            <Tabs defaultValue="kanban" className="flex-1 flex flex-col overflow-hidden">
                <div className="border-b border-gray-200 dark:border-gray-800 mb-4">
                    <TabsList className="bg-transparent h-auto p-0 gap-6">
                        <TabsTrigger
                            value="kanban"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
                        >
                            Kanban
                        </TabsTrigger>
                        <TabsTrigger
                            value="list"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
                        >
                            List
                        </TabsTrigger>
                        <TabsTrigger
                            value="table"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
                        >
                            Table
                        </TabsTrigger>
                        <TabsTrigger
                            value="calendar"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
                        >
                            Calendar
                        </TabsTrigger>
                        <TabsTrigger
                            value="gantt"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
                        >
                            Timeline (Gantt)
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="kanban" className="flex-1 overflow-hidden mt-0 outline-none">
                    <KanbanBoard initialData={project} />
                </TabsContent>
                <TabsContent value="list" className="flex-1 overflow-auto mt-0 outline-none">
                    <ListView project={project} />
                </TabsContent>
                <TabsContent value="table" className="flex-1 overflow-auto mt-0 outline-none">
                    <TableView project={project} />
                </TabsContent>
                <TabsContent value="calendar" className="flex-1 overflow-auto mt-0 outline-none">
                    <CalendarView project={project} />
                </TabsContent>
                <TabsContent value="gantt" className="flex-1 overflow-auto mt-0 outline-none">
                    <GanttView project={project} />
                </TabsContent>
            </Tabs>
        </div>
    )
}

