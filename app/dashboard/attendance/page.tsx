"use client"

import { useState, useEffect, useCallback } from 'react'
import { getTimeEntries } from '@/lib/actions/time-tracking'
import { format } from 'date-fns'
import { History, Loader2, MapPin, Calendar as CalendarIcon, Filter, X, ChevronRight, ChevronDown } from 'lucide-react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
} from "@/components/ui/command"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function AttendancePage() {
    // ... existing state ...
    const [entries, setEntries] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [date, setDate] = useState<Date>()
    const [month, setMonth] = useState<string>('current')
    const [year, setYear] = useState<string>(new Date().getFullYear().toString())

    // Track expanded days by date string (YYYY-MM-DD)
    const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

    const toggleGroup = (dateKey: string) => {
        setExpandedGroups(prev => ({
            ...prev,
            [dateKey]: !prev[dateKey]
        }))
    }

    const fetchEntries = useCallback(async () => {
        setLoading(true)
        try {
            let filters: any = {}
            let range: 'monthly' | 'daily' | 'weekly' = 'monthly'

            if (date) {
                filters.date = date
                range = 'daily'
            } else {
                const targetYear = parseInt(year)
                let targetMonth = new Date().getMonth()

                if (month !== 'current') {
                    targetMonth = parseInt(month)
                }

                const filterDate = new Date()
                filterDate.setFullYear(targetYear)
                filterDate.setMonth(targetMonth)
                filters.month = filterDate
            }

            const data = await getTimeEntries(range, filters)
            setEntries(data)
        } catch (error) {
            console.error('Failed to fetch attendance:', error)
        } finally {
            setLoading(false)
        }
    }, [date, month, year])

    useEffect(() => {
        fetchEntries()
    }, [fetchEntries])

    // Helper to group entries
    const groupedEntries = entries.reduce((acc: any, entry: any) => {
        const dateKey = format(new Date(entry.clockIn), 'yyyy-MM-dd')
        if (!acc[dateKey]) {
            acc[dateKey] = []
        }
        acc[dateKey].push(entry)
        return acc
    }, {})

    // Sort groups by date desc (keys)
    const sortedGroups = Object.keys(groupedEntries).sort((a, b) => b.localeCompare(a))

    const calculateTotalDuration = (entries: any[]) => {
        const totalSeconds = entries.reduce((acc: number, curr: any) => {
            return acc + (curr.duration || 0)
        }, 0)
        const h = Math.floor(totalSeconds / 3600)
        const m = Math.floor((totalSeconds % 3600) / 60)
        return `${h}h ${m}m`
    }

    const calculateDuration = (start: string, end?: string | null) => {
        if (!end) return 'Active'
        const startTime = new Date(start).getTime()
        const endTime = new Date(end).getTime()
        const diff = Math.floor((endTime - startTime) / 1000)

        const h = Math.floor(diff / 3600)
        const m = Math.floor((diff % 3600) / 60)
        return `${h}h ${m}m`
    }

    const clearFilters = () => {
        setDate(undefined)
        setMonth('current')
        setYear(new Date().getFullYear().toString())
    }

    return (
        <div className="space-y-6">
            {/* ... Header and Filters ... */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Attendance</h2>
                    <p className="text-muted-foreground">View your daily check-in and check-out logs.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Date Picker */}
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                    "w-[180px] justify-start text-left font-normal",
                                    !date && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={(d) => {
                                    setDate(d)
                                    if (d) {
                                        setMonth('current')
                                        setYear(d.getFullYear().toString())
                                    }
                                }}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>

                    <div className="h-6 w-px bg-border hidden sm:block" />

                    {/* Month Combobox */}
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                className="w-[150px] justify-between"
                            >
                                {month !== 'current'
                                    ? format(new Date(2000, parseInt(month), 1), 'MMMM')
                                    : "Select Month..."}
                                <Filter className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[150px] p-0">
                            <Command>
                                <CommandInput placeholder="Search month..." />
                                <CommandEmpty>No month found.</CommandEmpty>
                                <CommandGroup>
                                    <CommandItem
                                        value="current"
                                        onSelect={() => {
                                            setMonth('current')
                                            setDate(undefined)
                                        }}
                                    >
                                        <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                month === 'current' ? "opacity-100" : "opacity-0"
                                            )}
                                        />
                                        Current Month
                                    </CommandItem>
                                    {Array.from({ length: 12 }, (_, i) => {
                                        const monthName = format(new Date(2000, i, 1), 'MMMM')
                                        return (
                                            <CommandItem
                                                key={i}
                                                value={monthName.toLowerCase()}
                                                onSelect={() => {
                                                    setMonth(i.toString())
                                                    setDate(undefined)
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        month === i.toString() ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {monthName}
                                            </CommandItem>
                                        )
                                    })}
                                </CommandGroup>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    {/* Year Combobox */}
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                className="w-[120px] justify-between"
                            >
                                {year ? year : "Select Year..."}
                                <Filter className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[120px] p-0">
                            <Command>
                                <CommandInput placeholder="Search year..." />
                                <CommandEmpty>No year found.</CommandEmpty>
                                <CommandGroup>
                                    {Array.from({ length: 5 }, (_, i) => {
                                        const y = (new Date().getFullYear() - i).toString()
                                        return (
                                            <CommandItem
                                                key={y}
                                                value={y}
                                                onSelect={(currentValue) => {
                                                    setYear(currentValue)
                                                    setDate(undefined)
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        year === y ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {y}
                                            </CommandItem>
                                        )
                                    })}
                                </CommandGroup>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    {(date || month !== 'current' || year !== new Date().getFullYear().toString()) && (
                        <Button variant="ghost" size="icon" onClick={clearFilters} title="Clear filters">
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        History
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50px]"></TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Clock In</TableHead>
                                        <TableHead>Clock Out</TableHead>
                                        <TableHead>Duration</TableHead>
                                        <TableHead className="text-right">Location</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {entries.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                No attendance records found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        sortedGroups.map((dateKey) => {
                                            const group = groupedEntries[dateKey]
                                            const isMultiple = group.length > 1
                                            const firstEntry = group[group.length - 1] // Last index is first chronological if fetch is desc?
                                            // Fetch orders by clockIn desc. So index 0 is latest.
                                            // First Entry (Morning) -> Last index.
                                            // Latest Entry (Evening) -> Index 0.

                                            // Wait, usually list is desc.
                                            // group[0] is latest (Clock Out time?).
                                            // group[last] is earliest (Clock In time?).

                                            // For summary row:
                                            // Clock In: Earliest (last item)
                                            // Clock Out: Latest (first item) - if clocked out.

                                            const earliestEntry = group[group.length - 1]
                                            const latestEntry = group[0]

                                            const isExpanded = expandedGroups[dateKey]

                                            if (isMultiple) {
                                                return (
                                                    <>
                                                        <TableRow
                                                            key={dateKey}
                                                            className="cursor-pointer hover:bg-muted/50 font-medium bg-muted/20"
                                                            onClick={() => toggleGroup(dateKey)}
                                                        >
                                                            <TableCell>
                                                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                                            </TableCell>
                                                            <TableCell>
                                                                {format(new Date(dateKey), 'MMM d, yyyy')}
                                                                <Badge variant="outline" className="ml-2 text-xs font-normal">
                                                                    {group.length} sessions
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                {format(new Date(earliestEntry.clockIn), 'hh:mm a')}
                                                            </TableCell>
                                                            <TableCell>
                                                                {latestEntry.clockOut ? format(new Date(latestEntry.clockOut), 'hh:mm a') : 'Active'}
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge variant="secondary">
                                                                    {calculateTotalDuration(group)}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                -
                                                            </TableCell>
                                                        </TableRow>

                                                        {isExpanded && group.map((entry: any) => (
                                                            <TableRow key={entry.id} className="bg-muted/10 border-b-0">
                                                                <TableCell></TableCell>
                                                                <TableCell className="pl-10 text-muted-foreground text-sm">
                                                                    Session
                                                                </TableCell>
                                                                <TableCell className="text-muted-foreground text-sm">
                                                                    {format(new Date(entry.clockIn), 'hh:mm a')}
                                                                </TableCell>
                                                                <TableCell className="text-muted-foreground text-sm">
                                                                    {entry.clockOut ? format(new Date(entry.clockOut), 'hh:mm a') : '-'}
                                                                </TableCell>
                                                                <TableCell className="text-muted-foreground text-sm">
                                                                    {calculateDuration(entry.clockIn, entry.clockOut)}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {entry.addressIn ? (
                                                                        <div className="flex justify-end gap-1 items-center" title={entry.addressIn}>
                                                                            <span className="text-xs text-muted-foreground truncate max-w-[200px]">{entry.addressIn}</span>
                                                                            <MapPin className="h-3 w-3 text-muted-foreground" />
                                                                        </div>
                                                                    ) : '-'}
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </>
                                                )
                                            } else {
                                                // Single Entry - Show as normal
                                                const entry = group[0]
                                                return (
                                                    <TableRow key={entry.id}>
                                                        <TableCell></TableCell>
                                                        <TableCell className="font-medium">
                                                            {format(new Date(entry.clockIn), 'MMM d, yyyy')}
                                                        </TableCell>
                                                        <TableCell>
                                                            {format(new Date(entry.clockIn), 'hh:mm a')}
                                                        </TableCell>
                                                        <TableCell>
                                                            {entry.clockOut ? format(new Date(entry.clockOut), 'hh:mm a') : '-'}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={entry.clockOut ? "secondary" : "default"}>
                                                                {calculateDuration(entry.clockIn, entry.clockOut)}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {entry.addressIn ? (
                                                                <div className="flex justify-end gap-1 items-center" title={entry.addressIn}>
                                                                    <span className="text-xs text-muted-foreground truncate max-w-[200px]">{entry.addressIn}</span>
                                                                    <MapPin className="h-3 w-3 text-muted-foreground" />
                                                                </div>
                                                            ) : '-'}
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            }
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
