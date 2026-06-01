'use server'

import prisma from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getUser } from './projects'

export async function updateProfile(formData: FormData) {
    const user = await getUser()
    const name = formData.get('name') as string
    const avatarUrl = formData.get('avatarUrl') as string

    if (!name) return { error: 'Name is required' }

    await prisma.user.update({
        where: { id: user.id },
        data: {
            name,
            avatarUrl: avatarUrl || undefined
        }
    })

    revalidatePath('/dashboard')
    return { success: true }
}

export async function uploadAvatar(formData: FormData) {
    const user = await getUser()
    const file = formData.get('file') as File

    if (!file) return { error: 'No file provided' }
    if (!file.type.startsWith('image/')) return { error: 'File must be an image' }

    const supabase = createClient()

    // Create bucket if not exists (Supabase might require admin for this, 
    // but we'll try or assume 'avatars' bucket exists and is public)
    const fileName = `${user.id}-${Date.now()}.${file.name.split('.').pop()}`

    const { data, error } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
            upsert: true,
            contentType: file.type
        })

    if (error) {
        // If bucket doesn't exist, we might get an error. 
        // In a real project, the user should have created the bucket.
        console.error('Storage error:', error)
        return { error: 'Failed to upload image. Ensure "avatars" bucket exists and is public.' }
    }

    const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName)

    return { success: true, url: publicUrl }
}

export async function searchUsers(query: string) {
    const where = query ? {
        OR: [
            { name: { contains: query, mode: 'insensitive' as const } },
            { email: { contains: query, mode: 'insensitive' as const } }
        ]
    } : {}

    const users = await prisma.user.findMany({
        where,
        take: 10,
        select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true
        }
    })

    return users
}
