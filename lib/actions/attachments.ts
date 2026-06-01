'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { writeFile, unlink, mkdir } from 'fs/promises'
import { join } from 'path'
import { cwd } from 'process'

export async function uploadAttachment(formData: FormData) {
    try {
        const file = formData.get('file') as File
        const taskId = formData.get('taskId') as string
        const uploaderId = formData.get('uploaderId') as string

        if (!file || !taskId || !uploaderId) {
            return { success: false, error: 'Missing fields' }
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Create unique name
        const uniqueName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`
        const uploadDir = join(cwd(), 'public', 'uploads')

        try {
            await mkdir(uploadDir, { recursive: true })
        } catch (e) {
            // Ignore if exists
        }

        const path = join(uploadDir, uniqueName)
        await writeFile(path, buffer)

        const attachment = await prisma.attachment.create({
            data: {
                name: file.name,
                url: `/uploads/${uniqueName}`,
                size: file.size,
                type: file.type,
                taskId,
                uploaderId,
            }
        })

        revalidatePath(`/dashboard/projects`)
        return { success: true, attachment }
    } catch (error) {
        console.error('Upload error:', error)
        return { success: false, error: 'Failed to upload file' }
    }
}

export async function deleteAttachment(attachmentId: string) {
    try {
        const attachment = await prisma.attachment.findUnique({
            where: { id: attachmentId }
        })

        if (!attachment) {
            return { success: false, error: 'Attachment not found' }
        }

        // Delete from DB
        await prisma.attachment.delete({
            where: { id: attachmentId }
        })

        // Delete from filesystem
        const fileName = attachment.url.split('/').pop()
        if (fileName) {
            const path = join(cwd(), 'public', 'uploads', fileName)
            try {
                await unlink(path)
            } catch (e) {
                console.error('Failed to delete file:', e)
            }
        }

        revalidatePath(`/dashboard/projects`)
        return { success: true }
    } catch (error) {
        return { success: false, error: 'Failed to delete attachment' }
    }
}
