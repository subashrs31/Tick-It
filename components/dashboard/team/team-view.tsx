'use client'

import { useState } from 'react'
import { Hash, Users, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ChatInterface } from './chat-interface'
import { AddMemberDialog } from './add-member-dialog'

interface TeamViewProps {
    team: any
    currentUser: any
    channels: any[]
    members: any[]
    initialChannelMessages: any[]
}

export function TeamView({ team, currentUser, channels, members, initialChannelMessages }: TeamViewProps) {
    const [activeView, setActiveView] = useState<'CHANNEL' | 'DM'>('CHANNEL')
    const [activeId, setActiveId] = useState<string>(channels[0]?.id || '') // Default to first channel
    // For DMs, activeId is the otherUserId

    // We need to fetch messages when switching. For V1 we might just pass all or fetch on client.
    // Client fetching is better for switching.
    // However, I constructed ChatInterface to take `messages`.
    // I will refactor ChatInterface to Fetch messages itself if I pass it a fetcher?
    // Or I can lift state up.
    // Simpler: Just force a hard navigation or use SWR/React Query.
    // Given the constraints and "Asana Clone" robust style, let's use a server component page for specific channels/DMs?
    // /dashboard/team/[teamId]/channel/[channelId]
    // /dashboard/team/[teamId]/dm/[userId]
    // That's best for deep linking.

    // BUT, the user asked for "Inside the team I should be able to...".
    // Let's keep it single page for now to be "like Teams app" which often SPA.
    // I'll make this Component fetch messages on change.

    const [messages, setMessages] = useState<any[]>(initialChannelMessages)
    const [loading, setLoading] = useState(false)
    const [dmRecipientName, setDmRecipientName] = useState('')

    // Fetch messages logic would go here.
    // Since I can't import server actions directly into useEffect cleanly without some wrapper or just calling them (Next.js 14 allows this).

    // Let's actually use separate Routes for cleaner architecture if I can.
    // But I'm in `app/dashboard/team/page.tsx`.
    // Let's implement the fetching here.

    const handleViewChange = async (type: 'CHANNEL' | 'DM', id: string, name?: string) => {
        setActiveView(type)
        setActiveId(id)
        if (name) setDmRecipientName(name)

        setLoading(true)
        try {
            // Dynamic import or passed prop for fetcher?
            // I'll use a hack to call the server action from here directly.
            // Wait, I need to import `getMessages` and `getDirectMessages`.
            const { getMessages, getDirectMessages } = await import('@/lib/actions/chat')

            let data = []
            if (type === 'CHANNEL') {
                data = await getMessages(id)
            } else {
                data = await getDirectMessages(id)
            }
            setMessages(data)
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex h-[calc(100vh-8rem)] gap-6">
            {/* Sidebar */}
            <div className="w-64 flex flex-col gap-6 shrink-0">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Channels</h3>
                    </div>
                    <div className="space-y-1">
                        {channels.map(channel => (
                            <button
                                key={channel.id}
                                onClick={() => handleViewChange('CHANNEL', channel.id)}
                                className={cn(
                                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                                    activeView === 'CHANNEL' && activeId === channel.id
                                        ? "bg-primary/10 text-primary"
                                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                )}
                            >
                                <Hash size={16} />
                                {channel.name}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 flex-1">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Direct Messages</h3>
                        <AddMemberDialog teamId={team.id} />
                    </div>
                    <div className="space-y-1">
                        {members.length === 0 && (
                            <div className="text-xs text-muted-foreground px-2">No other members yet.</div>
                        )}
                        {members.map(member => (
                            <button
                                key={member.id}
                                onClick={() => handleViewChange('DM', member.id, member.name)}
                                className={cn(
                                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                                    activeView === 'DM' && activeId === member.id
                                        ? "bg-primary/10 text-primary"
                                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                                )}
                            >
                                <div className="relative">
                                    <div className="w-2 h-2 rounded-full bg-green-500 absolute -bottom-0.5 -right-0.5 ring-2 ring-white dark:ring-gray-950" />
                                    <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] overflow-hidden">
                                        {member.avatarUrl ? <img src={member.avatarUrl} alt="" /> : member.name[0]}
                                    </div>
                                </div>
                                <span className="truncate">{member.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1">
                {loading ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                        Loading...
                    </div>
                ) : (
                    <ChatInterface
                        currentUser={currentUser}
                        type={activeView}
                        id={activeId}
                        messages={messages}
                        teamId={team.id}
                        recipientName={dmRecipientName}
                    />
                )}
            </div>
        </div>
    )
}
