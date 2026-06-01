"use client"

import { useMemo } from 'react'
import {
    format,
    addDays,
    startOfDay,
    differenceInDays,
    startOfWeek,
    eachDayOfInterval,
    isSameDay,
} from 'date-fns'
import { Calendar, UserCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from "@/lib/utils"

interface GanttViewProps {
    project: any
}

export default function GanttView({ project }: GanttViewProps) {
    const today = startOfDay(new Date())
    const startDate = useMemo(() => startOfWeek(addDays(today, -7)), [today])
    const endDate = useMemo(() => addDays(startDate, 30), [startDate])

    const timelineDays = useMemo(() => eachDayOfInterval({
        start: startDate,
        end: endDate,
    }), [startDate, endDate])

    const allTasks = project.sections.flatMap((s: any) => s.tasks.map((t: any) => ({
        ...t,
        sectionName: s.name,
        sectionColor: s.color
    })))

    // For Gantt we need a duration, if none we default to 1 day starting at created date if no due date
    const tasksWithTimeline = useMemo(() => allTasks.map((task: any) => {
        const start = task.dueDate ? startOfDay(new Date(task.dueDate)) : startOfDay(new Date(task.createdAt))
        const end = task.dueDate ? startOfDay(new Date(task.dueDate)) : addDays(start, 2)

        return {
            ...task,
            start,
            end,
            daysOffset: differenceInDays(start, startDate),
            duration: Math.max(differenceInDays(end, start) + 1, 1)
        }
    }).filter((t: any) => t.daysOffset >= -5 && t.daysOffset < 35), [allTasks, startDate])

    return (
        <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 flex flex-col h-full min-h-[500px] overflow-hidden">
            {/* Header / Timeline Labels */}
            <div className="flex border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 overflow-hidden shrink-0">
                <div className="w-[200px] shrink-0 p-4 font-bold text-sm border-r border-gray-200 dark:border-gray-800">
                    Tasks
                </div>
                <div className="flex-1 overflow-x-auto no-scrollbar">
                    <div className="flex min-w-[1200px]">
                        {timelineDays.map((day) => (
                            <div
                                key={day.toISOString()}
                                className={cn(
                                    "w-[40px] shrink-0 py-2 text-center border-r border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center",
                                    isSameDay(day, today) && "bg-primary/5 text-primary"
                                )}
                            >
                                <span className="text-[10px] font-bold uppercase opacity-50">{format(day, 'EEE')[0]}</span>
                                <span className="text-xs font-medium">{format(day, 'd')}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Task Rows */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col h-full">
                {tasksWithTimeline.map((task: any) => (
                    <div key={task.id} className="flex border-b border-gray-100 dark:border-gray-800 group hover:bg-gray-50/50 dark:hover:bg-gray-800/30 shrink-0">
                        <div className="w-[200px] shrink-0 p-3 flex flex-col gap-1 border-r border-gray-200 dark:border-gray-800">
                            <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">{task.title}</span>
                            <div className="flex items-center gap-1">
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: task.sectionColor || '#94A3B8' }} />
                                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">{task.sectionName}</span>
                            </div>
                        </div>
                        <div className="flex-1 overflow-x-auto no-scrollbar relative">
                            <div className="min-w-[1200px] h-full relative py-4">
                                {/* Grid Lines */}
                                <div className="absolute inset-0 flex">
                                    {timelineDays.map((day) => (
                                        <div
                                            key={day.toISOString()}
                                            className={cn(
                                                "w-[40px] shrink-0 h-full border-r border-gray-100/50 dark:border-gray-800/30",
                                                isSameDay(day, today) && "bg-primary/5"
                                            )}
                                        />
                                    ))}
                                </div>

                                {/* Task Bar */}
                                <div
                                    className="absolute h-6 rounded-md shadow-sm border border-black/5 flex items-center px-2 group/bar cursor-pointer"
                                    style={{
                                        left: `${task.daysOffset * 40}px`,
                                        width: `${task.duration * 40}px`,
                                        backgroundColor: task.sectionColor || '#94A3B8',
                                        opacity: 0.8
                                    }}
                                >
                                    <span className="text-[10px] font-bold text-white truncate drop-shadow-sm">
                                        {task.title}
                                    </span>

                                    {/* Tooltip on hover */}
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-[10px] rounded opacity-0 group-hover/bar:opacity-100 pointer-events-none z-10 transition-opacity whitespace-nowrap">
                                        {format(task.start, 'MMM d')} - {format(task.end, 'MMM d')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {tasksWithTimeline.length === 0 && (
                    <div className="flex-1 flex flex-col items-center justify-center p-20 text-muted-foreground">
                        <Calendar size={40} className="mb-4 opacity-20" />
                        <p className="text-sm">No tasks with dates found in this project.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
