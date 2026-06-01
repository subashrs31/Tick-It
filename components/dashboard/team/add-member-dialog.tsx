'use client'

import { useState } from 'react'
import { UserPlus, Loader2, Mail } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { inviteMember } from '@/lib/actions/chat'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export function AddMemberDialog({ teamId }: { teamId: string }) {
    const [open, setOpen] = useState(false)
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handleInvite() {
        if (!email) return
        setLoading(true)
        try {
            const result = await inviteMember(teamId, email)
            if (result.error) {
                toast.error(result.error)
            } else {
                toast.success('Member added successfully')
                setOpen(false)
                setEmail('')
                router.refresh()
            }
        } catch (error) {
            toast.error('Failed to add member')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <UserPlus size={16} /> Add Member
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add Team Member</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <p className="text-sm text-muted-foreground">
                        Enter the email address of the user you want to add to this team. They must already have an account.
                    </p>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <input
                                placeholder="user@example.com"
                                className="w-full pl-9 pr-4 py-2 rounded-md border border-gray-200 dark:border-gray-800 bg-background"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>
                    <Button
                        className="w-full"
                        onClick={handleInvite}
                        disabled={loading || !email}
                    >
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Add to Team
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
