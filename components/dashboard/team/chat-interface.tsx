'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, Hash, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { sendMessage, sendDirectMessage } from '@/lib/actions/chat'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useRealtime } from '@/components/providers/realtime-provider'

interface ChatInterfaceProps {
    currentUser: any
    type: 'CHANNEL' | 'DM'
    id: string // channelId or otherUserId
    messages: any[]
    teamId?: string // Required for channel msgs to revalidate path
    recipientName?: string // For DM header
}

export function ChatInterface({ currentUser, type, id, messages: initialMessages, teamId, recipientName }: ChatInterfaceProps) {
    const [messages, setMessages] = useState(initialMessages)
    const [newItem, setNewItem] = useState('')
    const [sending, setSending] = useState(false)
    const scrollRef = useRef<HTMLDivElement>(null)
    const { socket, isConnected } = useRealtime()

    // Sync initial messages when they change (prop update)
    useEffect(() => {
        setMessages(initialMessages)
    }, [initialMessages])

    // Realtime Subscription
    useEffect(() => {
        if (!socket || !isConnected) return

        const roomName = type === 'CHANNEL'
            ? `channel_${id}`
            : `dm_${[currentUser.id, id].sort().join('_')}`

        // Join the room
        socket.emit('join-room', roomName)

        // Listen for new messages
        const handleNewMessage = (newMsg: any) => {
            setMessages(current => {
                // Deduplication: if we already have this message (e.g. from optimistic update or revalidation), ignore
                if (current.find(m => m.id === newMsg.id)) return current

                // If we sent it, we might have an optimistic one with a temp ID.
                // ideally we replace it, but for now let's just ensure we don't duplicate by ID.
                // Our optimistic ID starts with 'optimistic-'. Real ID is UUID.

                return [...current, newMsg]
            })
        }

        socket.on('new-message', handleNewMessage)

        return () => {
            socket.emit('leave-room', roomName)
            socket.off('new-message', handleNewMessage)
        }
    }, [socket, isConnected, type, id, currentUser.id])


    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    async function handleSend(e: React.FormEvent) {
        e.preventDefault()
        if (!newItem.trim() || sending) return

        const content = newItem.trim()
        setNewItem('') // Clear immediately for speed

        // Optimistic Update
        const optimisticMsg = {
            id: 'optimistic-' + Date.now(),
            content,
            senderId: currentUser.id,
            createdAt: new Date(),
            sender: currentUser
        }
        setMessages(prev => [...prev, optimisticMsg])
        setSending(true)

        try {
            if (type === 'CHANNEL' && teamId) {
                await sendMessage(id, content, teamId)
            } else if (type === 'DM') {
                await sendDirectMessage(id, content)
            }
            // Success - the server action will revalidate, and we might get a duplicate from realtime
            // The duplicate check in useEffect handles the Key collision if IDs match.
            // But optimistic ID is different.
            // We should replace the optimistic one with the real one when it arrives?
            // Or just let the prop update wipe it out.
        } catch (error) {
            console.error(error)
            // Rollback on error
            setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id))
            setNewItem(content) // internal restore
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-12rem)] bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-900/50">
                {type === 'CHANNEL' ? (
                    <div className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-800 flex items-center justify-center text-gray-500">
                        <Hash size={16} />
                    </div>
                ) : (
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {recipientName?.charAt(0) || '?'}
                    </div>
                )}
                <div>
                    <h3 className="font-bold text-sm">
                        {type === 'CHANNEL' ? 'General' : recipientName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        {type === 'CHANNEL' ? 'Team Chat' : 'Direct Message'}
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.length === 0 && (
                    <div className="text-center text-muted-foreground py-12">
                        <p>No messages yet. Start the conversation!</p>
                    </div>
                )}

                {messages.map((msg, i) => {
                    const isMe = msg.senderId === currentUser.id
                    return (
                        <div key={msg.id} className={cn("flex gap-3", isMe ? "flex-row-reverse" : "")}>
                            <Avatar className="w-8 h-8 mt-1">
                                <AvatarFallback className={isMe ? "bg-primary text-white" : "bg-gray-200 dark:bg-gray-800"}>
                                    {msg.sender?.name?.charAt(0) || '?'}
                                </AvatarFallback>
                            </Avatar>
                            <div className={cn(
                                "max-w-[70%] rounded-lg p-3 text-sm",
                                isMe
                                    ? "bg-primary text-primary-foreground rounded-tr-none"
                                    : "bg-gray-100 dark:bg-gray-800 rounded-tl-none"
                            )}>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-xs opacity-90">{msg.sender?.name || 'User'}</span>
                                    <span className="text-[10px] opacity-70">
                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Input */}
            <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-800">
                <form onSubmit={handleSend} className="flex gap-2">
                    <input
                        value={newItem}
                        onChange={(e) => setNewItem(e.target.value)}
                        placeholder={`Message ${type === 'CHANNEL' ? '#General' : recipientName}...`}
                        className="flex-1 px-4 py-2 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        disabled={sending}
                    />
                    <button
                        type="submit"
                        disabled={sending || !newItem.trim()}
                        className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 transition-all"
                    >
                        {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                    </button>
                </form>
            </div>
        </div>
    )
}
