"use client"

import { useState, useEffect, useCallback } from 'react'
import { History, Play, Square, Timer, MapPin, Loader2 } from 'lucide-react'
import { clockIn, clockOut, getActiveSession } from '@/lib/actions/time-tracking'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function TimeTracker() {
    const [session, setSession] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState(false)
    const [elapsed, setElapsed] = useState(0)

    const fetchSession = useCallback(async () => {
        const active = await getActiveSession()
        setSession(active)
        setLoading(false)

        if (active) {
            const start = new Date(active.clockIn).getTime()
            const now = new Date().getTime()
            setElapsed(Math.floor((now - start) / 1000))
        }
    }, [])

    useEffect(() => {
        fetchSession()
    }, [fetchSession])

    useEffect(() => {
        let interval: NodeJS.Timeout
        if (session && !session.clockOut) {
            interval = setInterval(() => {
                setElapsed(prev => prev + 1)
            }, 1000)
        }
        return () => clearInterval(interval)
    }, [session])

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600)
        const m = Math.floor((seconds % 3600) / 60)
        const s = seconds % 60
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    const handleClockIn = async () => {
        setActionLoading(true)

        // Get Geolocation
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const result = await clockIn(pos.coords.latitude, pos.coords.longitude)
                    if (result.success) {
                        setSession(result.session)
                        setElapsed(0)
                        toast.success('Successfully clocked in!')
                    } else {
                        toast.error(result.error || 'Failed to clock in')
                    }
                } catch (error) {
                    toast.error('An error occurred during clock in')
                } finally {
                    setActionLoading(false)
                }
            },
            async (err) => {
                toast.warning('Location permission denied. Clocking in without coordinates.')
                try {
                    const result = await clockIn()
                    if (result.success) {
                        setSession(result.session)
                        setElapsed(0)
                        toast.success('Clocked in (no location)')
                    }
                } finally {
                    setActionLoading(false)
                }
            }
        )
    }

    const handleClockOut = async () => {
        if (!session) return
        setActionLoading(true)

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const result = await clockOut(session.id, pos.coords.latitude, pos.coords.longitude)
                    if (result.success) {
                        setSession(null)
                        setElapsed(0)
                        toast.success('Successfully clocked out! Duration: ' + formatTime(result.session.duration || 0))
                    }
                } finally {
                    setActionLoading(false)
                }
            },
            async () => {
                try {
                    const result = await clockOut(session.id)
                    if (result.success) {
                        setSession(null)
                        setElapsed(0)
                        toast.success('Clocked out (no location)')
                    }
                } finally {
                    setActionLoading(false)
                }
            }
        )
    }

    if (loading) return (
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-50 dark:bg-gray-800 animate-pulse">
            <div className="w-4 h-4 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="w-16 h-3 rounded bg-gray-200 dark:bg-gray-700" />
        </div>
    )

    return (
        <div className="flex items-center gap-2">
            {session ? (
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 shadow-sm animate-in fade-in slide-in-from-top-2 duration-500">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                        <span className="text-sm font-mono font-bold text-primary tabular-nums">
                            {formatTime(elapsed)}
                        </span>
                        <div className="h-3 w-px bg-primary/20" />
                        <div className="flex items-center gap-1 text-[10px] text-primary/70 font-bold uppercase tracking-wider">
                            <Timer size={10} />
                            Working
                        </div>
                    </div>
                    <button
                        onClick={handleClockOut}
                        disabled={actionLoading}
                        className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                    >
                        {actionLoading ? <Loader2 size={12} className="animate-spin" /> : <Square size={12} fill="currentColor" />}
                        Clock Out
                    </button>
                </div>
            ) : (
                <button
                    onClick={handleClockIn}
                    disabled={actionLoading}
                    className="group flex items-center gap-2 px-5 py-2 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-primary transition-all shadow-sm hover:shadow-md active:scale-95 disabled:opacity-50"
                >
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                        {actionLoading ? <Loader2 size={12} className="animate-spin" /> : <Play size={10} fill="currentColor" className="ml-0.5" />}
                    </div>
                    <div className="flex flex-col items-start">
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-200 leading-none">Clock In</span>
                        <span className="text-[10px] text-gray-400 font-medium">Capture Location</span>
                    </div>
                </button>
            )}
        </div>
    )
}
