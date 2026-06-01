'use server'

import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { enqueue } from '@/lib/queue/message-queue'
import Redis from 'ioredis'

// Redis for publishing events
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

async function publishEvent(channelName: string, event: string, data: any) {
    try {
        const message = JSON.stringify({ room: channelName, event, data })
        await redis.publish('chat-messages', message)
    } catch (error) {
        console.error('Failed to publish socket event:', error)
    }
}

async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) throw new Error('Unauthorized')

    const dbUser = await prisma.user.findUnique({ where: { email: user.email } })
    if (!dbUser) throw new Error('User not found')

    return dbUser
}

// Channels
export async function getChannels(teamId: string) {
    const user = await getUser()
    // Verify membership
    const isMember = await prisma.teamSpaceMember.findUnique({
        where: { userId_teamId: { userId: user.id, teamId } }
    })
    if (!isMember) throw new Error('Unauthorized')

    let channels = await prisma.channel.findMany({
        where: { teamId },
        orderBy: { createdAt: 'asc' }
    })

    // Create default 'General' channel if none exist
    if (channels.length === 0) {
        await prisma.channel.create({
            data: { name: 'General', teamId }
        })
        channels = await prisma.channel.findMany({ where: { teamId } })
    }

    return channels
}

export async function createChannel(teamId: string, name: string) {
    const user = await getUser()
    // Verify membership
    const isMember = await prisma.teamSpaceMember.findUnique({
        where: { userId_teamId: { userId: user.id, teamId } }
    })
    if (!isMember) throw new Error('Unauthorized')

    // Create channel
    try {
        const channel = await prisma.channel.create({
            data: { name, teamId }
        })
        revalidatePath(`/dashboard/team/${teamId}`)
        return { success: true, channel }
    } catch (error) {
        console.error('Failed to create channel:', error)
        return { error: 'Failed to create channel. It might already exist.' }
    }
}

// Messages
export async function getMessages(channelId: string) {
    // Ideally verify channel access via team membership
    const messages = await prisma.message.findMany({
        where: { channelId },
        include: { sender: true },
        orderBy: { createdAt: 'asc' }
    })
    return messages
}

export async function sendMessage(channelId: string, content: string, teamId: string) {
    const user = await getUser()
    if (!content.trim()) return

    // 1. Save to DB (Synchronous for data integrity)
    const message = await prisma.message.create({
        data: {
            content,
            channelId,
            senderId: user.id
        }
    })

    // 2. Publish to Redis for Realtime (Socket.io)
    await publishEvent(`channel_${channelId}`, 'new-message', {
        ...message,
        sender: user // Include sender details for immediate UI display
    })

    // 3. Enqueue background tasks
    await enqueue({
        type: 'MESSAGE',
        payload: {
            messageId: message.id,
            content: message.content,
            senderId: message.senderId,
            channelId,
            teamId
        }
    })

    revalidatePath(`/dashboard/team/${teamId}`)
    return message
}

// Direct Messages
export async function getTeamMembers(teamId: string) {
    const user = await getUser()
    const members = await prisma.teamSpaceMember.findMany({
        where: { teamId },
        include: { user: true }
    })
    return members.map(m => m.user).filter(u => u.id !== user.id) // Exclude self
}

export async function getDirectMessages(otherUserId: string) {
    const user = await getUser()

    return await prisma.directMessage.findMany({
        where: {
            OR: [
                { senderId: user.id, receiverId: otherUserId },
                { senderId: otherUserId, receiverId: user.id }
            ]
        },
        include: { sender: true, receiver: true },
        orderBy: { createdAt: 'asc' }
    })
}

export async function sendDirectMessage(receiverId: string, content: string) {
    const user = await getUser()
    if (!content.trim()) return

    const message = await prisma.directMessage.create({
        data: {
            content,
            senderId: user.id,
            receiverId
        }
    })

    // Publish to Redis
    // We publish to BOTH sender and receiver's "personal" rooms or a shared DM room
    // A shared DM room ID convention: `dm_MINID_MAXID`
    const roomName = `dm_${[user.id, receiverId].sort().join('_')}`
    await publishEvent(roomName, 'new-message', {
        ...message,
        sender: user
    })

    // Enqueue for notifications
    await enqueue({
        type: 'MESSAGE',
        payload: {
            messageId: message.id,
            isDirect: true,
            receiverId
        }
    })

    revalidatePath('/dashboard/team')
    return message
}

// Invite Member
export async function inviteMember(teamId: string, email: string) {
    const user = await getUser()
    // Check if user exists
    const invitedUser = await prisma.user.findUnique({ where: { email } })

    if (!invitedUser) {
        return { error: 'User not found. They must sign up first.' }
    }

    try {
        await prisma.teamSpaceMember.create({
            data: {
                teamId,
                userId: invitedUser.id,
                role: 'MEMBER'
            }
        })
        revalidatePath(`/dashboard/team`)
        return { success: true }
    } catch (e) {
        return { error: 'User is already a member.' }
    }
}
