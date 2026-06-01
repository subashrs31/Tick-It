'use client'

import { useState, useEffect, useCallback } from 'react'
import { Check, ChevronsUpDown, Search, User as UserIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { searchUsers } from '@/lib/actions/user'
import { User } from '@prisma/client'

interface UserSelectorProps {
    selectedUser?: Partial<User> | null
    onSelect: (user: Partial<User> | null) => void
    placeholder?: string
    disabled?: boolean
    minimal?: boolean
}

export function UserSelector({ selectedUser, onSelect, placeholder = "Assign to...", disabled = false, minimal = false }: UserSelectorProps) {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [users, setUsers] = useState<Partial<User>[]>([])
    const [loading, setLoading] = useState(false)

    const fetchUsers = useCallback(async (searchQuery: string) => {
        setLoading(true)
        try {
            const results = await searchUsers(searchQuery)
            setUsers(results)
        } catch (error) {
            console.error('Failed to fetch users:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchUsers(query)
        }, 300)
        return () => clearTimeout(timer)
    }, [query, fetchUsers])

    // Initial fetch when popover opens
    useEffect(() => {
        if (open && users.length === 0) {
            fetchUsers('')
        }
    }, [open, users.length, fetchUsers])

    const getInitials = (name?: string | null) => {
        if (!name) return '?'
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2)
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    disabled={disabled}
                    aria-expanded={open}
                    className={cn(
                        "justify-between hover:bg-accent hover:text-accent-foreground transition-colors h-auto",
                        minimal ? "p-1.5 w-auto rounded-full border-none shadow-none bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800" : "w-full p-2"
                    )}
                >
                    <div className="flex items-center gap-2 overflow-hidden">
                        {selectedUser ? (
                            <>
                                <Avatar className={cn("border border-border", minimal ? "h-5 w-5" : "h-6 w-6")}>
                                    <AvatarImage src={selectedUser.avatarUrl || undefined} alt={selectedUser.name || 'User'} />
                                    <AvatarFallback className={cn("bg-primary/10 text-primary", minimal ? "text-[8px]" : "text-[10px]")}>
                                        {getInitials(selectedUser.name)}
                                    </AvatarFallback>
                                </Avatar>
                                {!minimal && <span className="truncate">{selectedUser.name || selectedUser.email}</span>}
                            </>
                        ) : (
                            <>
                                <div className={cn(
                                    "rounded-full border border-dashed border-muted-foreground flex items-center justify-center bg-muted/30",
                                    minimal ? "h-5 w-5" : "h-6 w-6"
                                )}>
                                    <UserIcon className={cn("text-muted-foreground", minimal ? "h-2.5 w-2.5" : "h-3 w-3")} />
                                </div>
                                {!minimal && <span className="text-muted-foreground">{placeholder}</span>}
                            </>
                        )}
                    </div>
                    {!minimal && <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[250px] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandInput
                        placeholder="Search users..."
                        value={query}
                        onValueChange={setQuery}
                    />
                    <CommandList>
                        {loading && (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                                Searching...
                            </div>
                        )}
                        {!loading && users.length === 0 && (
                            <CommandEmpty>No users found.</CommandEmpty>
                        )}
                        <CommandGroup>
                            {selectedUser && (
                                <CommandItem
                                    value="unassign"
                                    onSelect={() => {
                                        onSelect(null)
                                        setOpen(false)
                                    }}
                                    className="cursor-pointer text-destructive focus:text-destructive"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-6 rounded-full border border-destructive/30 flex items-center justify-center bg-destructive/5">
                                            <span className="text-[10px]">✕</span>
                                        </div>
                                        <span>Unassign</span>
                                    </div>
                                </CommandItem>
                            )}
                            {users.map((user) => (
                                <CommandItem
                                    key={user.id}
                                    value={user.id}
                                    onSelect={() => {
                                        onSelect(user as User)
                                        setOpen(false)
                                    }}
                                    className="cursor-pointer"
                                >
                                    <div className="flex items-center gap-2 flex-1 overflow-hidden">
                                        <Avatar className="h-6 w-6">
                                            <AvatarImage src={user.avatarUrl || undefined} alt={user.name || 'User'} />
                                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                {getInitials(user.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex flex-col overflow-hidden">
                                            <span className="truncate text-sm">{user.name}</span>
                                            <span className="truncate text-[10px] text-muted-foreground">{user.email}</span>
                                        </div>
                                    </div>
                                    <Check
                                        className={cn(
                                            "ml-auto h-4 w-4",
                                            selectedUser?.id === user.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
