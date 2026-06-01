"use client"

import { useState, useRef } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Camera, Loader2, User } from 'lucide-react'
import { uploadAvatar, updateProfile } from "@/lib/actions/user"
import { toast } from "sonner"

interface ProfileSettingsDialogProps {
    user: any
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function ProfileSettingsDialog({ user, open, onOpenChange }: ProfileSettingsDialogProps) {
    const [name, setName] = useState(user?.name || "")
    const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "")
    const [loading, setLoading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        const formData = new FormData()
        formData.append('file', file)

        setLoading(true)
        try {
            const result = await uploadAvatar(formData)
            if (result.success && result.url) {
                setAvatarUrl(result.url)
                toast.success('Image uploaded successfully')
            } else {
                toast.error(result.error || 'Failed to upload image')
            }
        } catch (error) {
            toast.error('An error occurred while uploading. Ensure "avatars" bucket is public.')
        } finally {
            setLoading(false)
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)

        const formData = new FormData()
        formData.append('name', name)
        formData.append('avatarUrl', avatarUrl)

        try {
            const result = await updateProfile(formData)
            if (result.success) {
                toast.success('Profile updated')
                onOpenChange(false)
            } else {
                toast.error(result.error || 'Failed to update profile')
            }
        } catch (error) {
            toast.error('An unexpected error occurred')
        } finally {
            setLoading(false)
        }
    }

    const initials = name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Profile Settings</DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-6 py-8">
                        {/* Avatar Upload Section */}
                        <div className="flex flex-col items-center gap-4">
                            <div className="relative group">
                                <Avatar className="h-24 w-24 border-2 border-primary/10 shadow-sm">
                                    <AvatarImage src={avatarUrl} />
                                    <AvatarFallback className="text-2xl font-bold bg-primary/5 text-primary">
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute inset-0 flex items-center justify-center bg-black/40 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Camera size={24} />
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">Click to upload a new profile picture</p>
                        </div>

                        {/* Name Input Section */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none">
                                Display Name
                            </label>
                            <div className="flex items-center gap-2 px-3 py-2 border rounded-md dark:bg-gray-800 dark:border-gray-700 outline-none focus-within:ring-2 focus-within:ring-primary/20">
                                <User className="text-muted-foreground" size={16} />
                                <input
                                    className="flex-1 bg-transparent border-none outline-none text-sm"
                                    placeholder="Enter your name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2 bg-primary text-white hover:bg-primary/90 rounded-md flex items-center gap-2"
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
