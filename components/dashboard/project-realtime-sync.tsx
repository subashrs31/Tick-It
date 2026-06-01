"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface ProjectRealtimeSyncProps {
    projectId: string
}

export function ProjectRealtimeSync({ projectId }: ProjectRealtimeSyncProps) {
    const router = useRouter()

    useEffect(() => {
        const supabase = createClient()
        const channel = supabase
            .channel(`project-tasks-${projectId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'Task',
                    filter: `projectId=eq.${projectId}`
                },
                () => {
                    console.log('Task changed, refreshing project data...')
                    router.refresh()
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [projectId, router])

    return null
}
