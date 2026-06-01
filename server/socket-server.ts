import { Server } from 'socket.io'
import { createServer } from 'http'
import Redis from 'ioredis'

// Redis Setup
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'
const redis = new Redis(redisUrl)
const subRedis = new Redis(redisUrl)

const httpServer = createServer()
const io = new Server(httpServer, {
    cors: {
        origin: '*', // Allow all origins for dev
        methods: ['GET', 'POST']
    }
})

// Subscribe to Redis Channel for cross-process communication
// The Next.js server will publish to this channel
subRedis.subscribe('chat-messages', (err, count) => {
    if (err) {
        console.error('Failed to subscribe: %s', err.message)
    } else {
        console.log(`Subscribed to ${count} channels. Listening for updates...`)
    }
})

subRedis.on('message', (channel, message) => {
    if (channel === 'chat-messages') {
        const parsed = JSON.parse(message)
        // parsed: { event: 'new-message', room: 'channel_123', data: messageObject }
        console.log('Broadcasting to room:', parsed.room)
        io.to(parsed.room).emit(parsed.event, parsed.data)
    }
})

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)

    socket.on('join-room', (roomId) => {
        socket.join(roomId)
        console.log(`Socket ${socket.id} joined room ${roomId}`)
    })

    socket.on('leave-room', (roomId) => {
        socket.leave(roomId)
        console.log(`Socket ${socket.id} left room ${roomId}`)
    })

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
    })
})

const PORT = 4000
httpServer.listen(PORT, () => {
    console.log(`> Socket.io Server running on port ${PORT}`)
})
