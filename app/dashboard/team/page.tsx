import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { TeamView } from '@/components/dashboard/team/team-view'
import { getChannels, getTeamMembers, getMessages } from '@/lib/actions/chat'
import { cookies } from 'next/headers'

async function getUser() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) return null
    return await prisma.user.findUnique({ where: { email: user.email } })
}

export default async function TeamPage() {
    const user = await getUser()
    if (!user) return <div>Please log in</div>

    // 1. Get active team from cookie or default to first joined team
    const cookieStore = cookies()
    let teamId = cookieStore.get('workspaceId')?.value

    if (!teamId) {
        // Fallback: Get first team user is member of
        const membership = await prisma.teamSpaceMember.findFirst({
            where: { userId: user.id },
            include: { team: true }
        })
        if (membership) {
            teamId = membership.teamId
        }
    }

    if (!teamId) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-xl font-bold mb-2">No Team Found</h2>
                <p className="text-muted-foreground">You need to join or create a team space to use the chat.</p>
            </div>
        )
    }

    const team = await prisma.teamSpace.findUnique({
        where: { id: teamId }
    })

    if (!team) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-xl font-bold mb-2">Team Not Found</h2>
                <p className="text-muted-foreground">The selected team does not exist or you don't have access.</p>
            </div>
        )
    }

    // 2. Fetch Initial Data
    const [channels, members] = await Promise.all([
        getChannels(teamId),
        getTeamMembers(teamId)
    ])

    // Load initial messages for the default channel (General usually first)
    // getChannels ensures at least one channel exists ('General')
    const initialChannelId = channels[0]?.id
    const initialMessages = initialChannelId ? await getMessages(initialChannelId) : []

    return (
        <div className="h-full flex flex-col">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{team.name}</h1>
                    <p className="text-sm text-muted-foreground">Team Collaboration</p>
                </div>
            </div>

            <TeamView
                team={team}
                currentUser={user}
                channels={channels}
                members={members}
                initialChannelMessages={initialMessages}
            />
        </div>
    )
}
