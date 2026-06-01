"use client"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { logout } from "@/lib/actions/projects"
import { useState } from "react"
import { useTheme } from "next-themes"
import { ProfileSettingsDialog } from "./profile-settings-dialog"

export function UserNav({ user }: { user: any }) {
    const { setTheme, theme } = useTheme()
    const [settingsOpen, setSettingsOpen] = useState(false)
    const initials = user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="relative h-8 w-8 rounded-full focus:outline-none ring-offset-2 focus:ring-2 focus:ring-primary/20">
                        <Avatar className="h-8 w-8">
                            <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{user?.name}</p>
                            <p className="text-xs leading-none text-muted-foreground">
                                {user?.email}
                            </p>
                        </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onSelect={() => setSettingsOpen(true)}
                    >
                        <User className="mr-2 h-4 w-4" />
                        <span>Set Profile</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground px-2 py-1.5 uppercase tracking-wider">Theme</DropdownMenuLabel>
                    <div className="flex items-center gap-1 px-1 py-1">
                        <button
                            onClick={() => setTheme('light')}
                            className={`flex-1 flex flex-col items-center justify-center p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme === 'light' ? 'bg-primary/5 text-primary' : 'text-gray-500'}`}
                        >
                            <Sun size={14} />
                            <span className="text-[10px] mt-1">Light</span>
                        </button>
                        <button
                            onClick={() => setTheme('dark')}
                            className={`flex-1 flex flex-col items-center justify-center p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme === 'dark' ? 'bg-primary/5 text-primary' : 'text-gray-500'}`}
                        >
                            <Moon size={14} />
                            <span className="text-[10px] mt-1">Dark</span>
                        </button>
                        <button
                            onClick={() => setTheme('system')}
                            className={`flex-1 flex flex-col items-center justify-center p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme === 'system' ? 'bg-primary/5 text-primary' : 'text-gray-500'}`}
                        >
                            <Monitor size={14} />
                            <span className="text-[10px] mt-1">System</span>
                        </button>
                    </div>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20 cursor-pointer"
                        onSelect={() => logout()}
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <ProfileSettingsDialog
                user={user}
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
            />
        </>
    )
}
