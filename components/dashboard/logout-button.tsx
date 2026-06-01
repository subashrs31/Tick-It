"use client"

import { logout } from '@/lib/actions/projects'
import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export function LogoutButton() {
    const [loading, setLoading] = useState(false)

    async function handleLogout() {
        setLoading(true)
        try {
            await logout()
        } catch (error) {
            console.error('Logout failed', error)
            setLoading(false)
        }
    }

    return (
        <button
            onClick={handleLogout}
            disabled={loading}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-600 rounded-md hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors disabled:opacity-50"
        >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <LogOut size={20} />}
            Logout
        </button>
    )
}
