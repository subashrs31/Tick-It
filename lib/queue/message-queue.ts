import Redis from 'ioredis'

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'

let redis: Redis | null = null

try {
    redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
            if (times > 3) {
                return null
            }
            return Math.min(times * 50, 2000)
        },
    })
} catch (error) {
    console.warn('Redis not configured, falling back to direct processing', error)
}

export type QueueJob = {
    type: 'MESSAGE' | 'NOTIFICATION'
    payload: any
}

export async function enqueue(job: QueueJob) {
    if (!redis) {
        console.log('Mock enqueuing job (Redis not available):', job)
        return
    }

    try {
        await redis.lpush('message_queue', JSON.stringify(job))
    } catch (error) {
        console.error('Failed to enqueue job:', error)
    }
}

export async function processQueue(handler: (job: QueueJob) => Promise<void>) {
    if (!redis) return

    while (true) {
        try {
            const result = await redis.brpop('message_queue', 0)
            if (result) {
                const [_, data] = result
                const job = JSON.parse(data) as QueueJob
                await handler(job)
            }
        } catch (error) {
            console.error('Error processing queue:', error)
            await new Promise(resolve => setTimeout(resolve, 1000))
        }
    }
}
