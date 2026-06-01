'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

interface RealtimeContextType {
    socket: Socket | null
    isConnected: boolean
}

const RealtimeContext = createContext<RealtimeContextType>({
    socket: null,
    isConnected: false,
})

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
    const [socket, setSocket] = useState<Socket | null>(null)
    const [isConnected, setIsConnected] = useState(false)

    useEffect(() => {
        // Connect to the separate Socket.io server
        const socketInstance = io('http://localhost:4000', {
            transports: ['websocket'], // Force WebSocket for performance
            autoConnect: true,
        })

        socketInstance.on('connect', () => {
            console.log('Socket connected:', socketInstance.id)
            setIsConnected(true)
        })

        socketInstance.on('disconnect', () => {
            console.log('Socket disconnected')
            setIsConnected(false)
        })

        setSocket(socketInstance)

        return () => {
            socketInstance.disconnect()
        }
    }, [])

    return (
        <RealtimeContext.Provider value={{ socket, isConnected }}>
            {children}
        </RealtimeContext.Provider>
    )
}

export const useRealtime = () => useContext(RealtimeContext)
