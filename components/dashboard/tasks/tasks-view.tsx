'use client'

import { useState } from 'react'
import { LayoutList, Calendar, CheckSquare, Users, User, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PersonalTaskList } from './personal-task-list'
import { ToDoGroupedView } from './todo-grouped-view'
import { DelegatedTasksList } from './delegated-tasks-list'
import Link from 'next/link'

interface TasksViewProps {
    assignedTasks: any[]
    delegatedTasks: any[]
    personalTasks: any[]
    completedTasks: any[]
}

export function TasksView({ assignedTasks, delegatedTasks, personalTasks, completedTasks }: TasksViewProps) {
    const [mainTab, setMainTab] = useState<'assigned' | 'today' | 'personal'>('assigned')
    const [todaySubTab, setTodaySubTab] = useState<'todo' | 'done' | 'delegated'>('todo')

    return (
        <div className="space-y-6">
            {/* Main Tabs */}
            <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-800">
                <button
                    onClick={() => setMainTab('assigned')}
                    className={cn(
                        "px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                        mainTab === 'assigned'
                            ? "border-primary text-primary"
                            : "border-transparent text-muted-foreground hover:text-gray-700 hover:border-gray-300"
                    )}
                >
                    <LayoutList size={16} /> Assigned to me
                </button>
                <button
                    onClick={() => setMainTab('today')}
                    className={cn(
                        "px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                        mainTab === 'today'
                            ? "border-primary text-primary"
                            : "border-transparent text-muted-foreground hover:text-gray-700 hover:border-gray-300"
                    )}
                >
                    <Calendar size={16} /> Today & Overdue
                </button>
                <button
                    onClick={() => setMainTab('personal')}
                    className={cn(
                        "px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                        mainTab === 'personal'
                            ? "border-primary text-primary"
                            : "border-transparent text-muted-foreground hover:text-gray-700 hover:border-gray-300"
                    )}
                >
                    <User size={16} /> Personal Tasks
                </button>
            </div>

            {/* Content Area */}
            <div className="min-h-[400px]">
                {mainTab === 'assigned' && (
                    <AssignedTasksView tasks={assignedTasks} />
                )}

                {mainTab === 'today' && (
                    <div className="flex gap-6">
                        {/* Sidebar for Sub-tabs */}
                        <div className="w-48 shrink-0 flex flex-col gap-1">
                            <button
                                onClick={() => setTodaySubTab('todo')}
                                className={cn(
                                    "text-left px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-between group",
                                    todaySubTab === 'todo' ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                )}
                            >
                                <span className="flex items-center gap-2"><Clock size={14} /> To Do</span>
                            </button>
                            <button
                                onClick={() => setTodaySubTab('done')}
                                className={cn(
                                    "text-left px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-between group",
                                    todaySubTab === 'done' ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                )}
                            >
                                <span className="flex items-center gap-2"><CheckSquare size={14} /> Done</span>
                            </button>
                            <button
                                onClick={() => setTodaySubTab('delegated')}
                                className={cn(
                                    "text-left px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-between group",
                                    todaySubTab === 'delegated' ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                )}
                            >
                                <span className="flex items-center gap-2"><Users size={14} /> Delegated</span>
                            </button>
                        </div>

                        {/* Sub Content */}
                        <div className="flex-1">
                            {todaySubTab === 'todo' && <ToDoGroupedView tasks={assignedTasks} />}
                            {todaySubTab === 'delegated' && <DelegatedTasksList tasks={delegatedTasks} />}
                            {todaySubTab === 'done' && <AssignedTasksView tasks={completedTasks} isCompletedView />}
                        </div>
                    </div>
                )}

                {mainTab === 'personal' && (
                    <PersonalTaskList tasks={personalTasks} />
                )}
            </div>
        </div>
    )
}

function AssignedTasksView({ tasks, isCompletedView = false }: { tasks: any[], isCompletedView?: boolean }) {
    if (tasks.length === 0) {
        return <div className="p-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">No tasks found.</div>
    }

    return (
        <div className="space-y-2">
            {tasks.map(task => (
                <Link
                    key={task.id}
                    href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                    className={cn(
                        "block p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg hover:border-primary transition-all shadow-sm",
                        isCompletedView && "opacity-75"
                    )}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center",
                                isCompletedView ? "bg-green-500 border-green-500 text-white" : "border-gray-300"
                            )}>
                                {isCompletedView && <CheckSquare size={10} />}
                            </div>
                            <h4 className={cn("font-medium text-sm", isCompletedView && "line-through text-muted-foreground")}>{task.title}</h4>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-muted-foreground">
                                {task.project.name}
                            </span>
                        </div>
                        {task.dueDate && (
                            <span className="text-xs text-muted-foreground">
                                {isCompletedView ? "Completed" : `Due ${new Date(task.dueDate).toLocaleDateString()}`}
                            </span>
                        )}
                    </div>
                </Link>
            ))}
        </div>
    )
}
