"use client"

import { useState } from 'react'
import { ChevronDown, Plus, Check } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { CreateTeamSpaceDialog } from './create-workspace-dialog'

import { setActiveTeamSpace } from '@/lib/actions/projects'

interface TeamSpaceSwitcherProps {
    workspaces: any[]
    activeTeamSpaceId?: string
}

export function TeamSpaceSwitcher({ workspaces, activeTeamSpaceId }: TeamSpaceSwitcherProps) {
    const [isOpen, setIsOpen] = useState(false)
    const router = useRouter()

    const activeWorkspace = workspaces.find(ws => ws.id === activeTeamSpaceId) || workspaces[0]

    async function handleSwitch(teamId: string) {
        setIsOpen(false)
        await setActiveTeamSpace(teamId)
        router.refresh()
    }

    return (
        <div
            className="relative px-4 mb-4"
            onMouseLeave={() => setIsOpen(false)}
        >
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
            >
                <div className="flex items-center gap-2 overflow-hidden">
                    <div className="w-6 h-6 rounded bg-primary flex-shrink-0 flex items-center justify-center text-[10px] text-white font-bold">
                        {activeWorkspace?.name?.[0]?.toUpperCase()}
                    </div>
                    <span className="text-sm font-medium truncate text-gray-700 dark:text-gray-200">
                        {activeWorkspace?.name || 'Loading...'}
                    </span>
                </div>
                <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute top-full left-4 right-4 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-xl z-50 py-1">
                    <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                        TeamSpaces
                    </div>
                    {workspaces.map((ws) => (
                        <button
                            key={ws.id}
                            className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            onClick={() => handleSwitch(ws.id)}
                        >
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-[10px]">
                                    {ws.name?.[0]?.toUpperCase()}
                                </div>
                                <span>{ws.name}</span>
                            </div>
                            {ws.id === activeWorkspace?.id && <Check size={14} className="text-primary" />}
                        </button>
                    ))}
                    <div className="h-px bg-gray-200 dark:border-gray-800 my-1" />
                    <CreateTeamSpaceDialog>
                        <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-primary hover:bg-primary/5 transition-colors">
                            <Plus size={14} />
                            Create TeamSpace
                        </button>
                    </CreateTeamSpaceDialog>
                </div>
            )}
        </div>
    )
}
