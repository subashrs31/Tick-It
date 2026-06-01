"use client"

import { useState } from 'react'
import {
    format,
    addMonths,
    subMonths,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    isSameMonth,
    isSameDay,
    addDays,
    eachDayOfInterval,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Flag } from 'lucide-react'
import { cn } from "@/lib/utils"

interface CalendarViewProps {
    project: any
}

import { EditTaskDialog } from '@/components/dashboard/edit-task-dialog'

export default function CalendarView({ project }: CalendarViewProps) {
    const [currentMonth, setCurrentMonth] = useState(new Date())
    const [selectedTask, setSelectedTask] = useState<any>(null)
    const [editOpen, setEditOpen] = useState(false)

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))

    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(monthStart)
    const startDate = startOfWeek(monthStart)
    const endDate = endOfWeek(monthEnd)

    const calendarDays = eachDayOfInterval({
        start: startDate,
        end: endDate,
    })

    const allTasks = project.sections.flatMap((s: any) => s.tasks.map((t: any) => ({
        ...t,
        sectionName: s.name,
        sectionColor: s.color
    }))).filter((t: any) => t.dueDate)

    const getTasksForDay = (day: Date) => {
        return allTasks.filter((task: any) => isSameDay(new Date(task.dueDate), day))
    }

    return (
        <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 flex flex-col h-full min-h-[600px] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-4">
                    <h2 className="text-lg font-bold">
                        {format(currentMonth, 'MMMM yyyy')}
                    </h2>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={prevMonth}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <button
                            onClick={() => setCurrentMonth(new Date())}
                            className="px-3 py-1 text-sm bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                        >
                            Today
                        </button>
                        <button
                            onClick={nextMonth}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 grid grid-cols-7 grid-rows-[auto_1fr] h-full overflow-hidden">
                {/* Days of week */}
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="py-2 text-center text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
                        {day}
                    </div>
                ))}

                {/* Days */}
                <div className="contents">
                    {calendarDays.map((day, i) => {
                        const dayTasks = getTasksForDay(day)
                        const isToday = isSameDay(day, new Date())
                        const isCurrentMonth = isSameMonth(day, monthStart)

                        return (
                            <div
                                key={day.toISOString()}
                                className={cn(
                                    "min-h-[100px] border-r border-b border-gray-200 dark:border-gray-800 p-2 transition-colors",
                                    !isCurrentMonth && "bg-gray-50/30 dark:bg-gray-800/20 text-gray-400",
                                    (i + 1) % 7 === 0 && "border-r-0"
                                )}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className={cn(
                                        "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full",
                                        isToday ? "bg-primary text-white" : "text-gray-700 dark:text-gray-300"
                                    )}>
                                        {format(day, 'd')}
                                    </span>
                                </div>
                                <div className="space-y-1 overflow-y-auto max-h-[80px] custom-scrollbar">
                                    {dayTasks.map((task: any) => (
                                        <div
                                            key={task.id}
                                            onClick={() => {
                                                setSelectedTask(task)
                                                setEditOpen(true)
                                            }}
                                            className="px-2 py-1 text-[10px] rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm truncate flex items-center gap-1 group cursor-pointer hover:border-primary transition-all"
                                            title={task.title}
                                        >
                                            <div
                                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                                style={{ backgroundColor: task.sectionColor || '#94A3B8' }}
                                            />
                                            <span className="truncate flex-1">{task.title}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
            {selectedTask && (
                <EditTaskDialog
                    task={selectedTask}
                    projectId={project.id}
                    open={editOpen}
                    onOpenChange={setEditOpen}
                />
            )}
        </div>
    )
}
