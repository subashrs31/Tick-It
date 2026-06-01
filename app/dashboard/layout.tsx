import Link from 'next/link'
import { LayoutDashboard, CheckSquare, Users, Settings, History as HistoryIcon, Briefcase, ListTodo, Timer } from 'lucide-react'
import { TeamSpaceSwitcher } from '@/components/dashboard/workspace-switcher'
import { getTeamSpaces, getProjects, getUser } from '@/lib/actions/projects'
import { cookies } from 'next/headers'
import { UserNav } from '@/components/dashboard/user-nav'
import { TimeTracker } from '@/components/dashboard/time-tracker'

const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'My Tasks', href: '/dashboard/tasks', icon: ListTodo },
    { name: 'Projects', href: '/dashboard/projects', icon: Briefcase },
    { name: 'Team', href: '/dashboard/team', icon: Users },
    { name: 'Time Tracking', href: '/dashboard/time-tracking', icon: Timer },
    { name: 'Attendance', href: '/dashboard/attendance', icon: HistoryIcon },
]

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const user = await getUser()
    const workspaces = await getTeamSpaces()
    const cookieStore = await cookies()
    const activeTeamSpaceId = cookieStore.get('activeTeamSpaceId')?.value
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const activeWorkspace = workspaces.find(ws => ws.id === activeTeamSpaceId) || workspaces[0]

    return (
        <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
            {/* Sidebar */}
            <aside className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 hidden md:flex flex-col">
                <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-gray-800 mb-4">
                    <h1 className="text-xl font-bold text-primary">Zenith</h1>
                </div>

                <TeamSpaceSwitcher workspaces={workspaces} activeTeamSpaceId={activeTeamSpaceId} />

                <nav className="flex-1 p-4 space-y-4 overflow-y-auto">
                    <div className="space-y-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                                <item.icon size={18} />
                                {item.name}
                            </Link>
                        ))}
                    </div>
                </nav>

                <div className="p-4 border-t border-gray-200 dark:border-gray-800">
                    <Link href="/dashboard/settings" className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
                        <Settings size={18} />
                        Settings
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Top Header */}
                <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-6 shrink-0">
                    <div className="flex items-center gap-4">
                        <h1 className="text-xl font-bold text-primary md:hidden">Zenith</h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <TimeTracker />
                        <UserNav user={user} />
                    </div>
                </header>

                <div className="flex-1 overflow-auto p-6">
                    {children}
                </div>
            </main>
        </div>
    )
}
