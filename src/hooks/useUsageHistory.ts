import { useQuery } from '@tanstack/react-query'
import { blink } from '../blink/client'

export interface UsageDay {
  id: string
  userId: string
  date: string
  messageCount: number
  imageCount: number
  planTier: string
  createdAt: string
}

export function useUsageHistory(userId: string | undefined) {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ['usageHistory', userId],
    queryFn: async () => {
      if (!userId) return []
      // Pull last 30 days from the existing userUsage table
      const rows = await blink.db.userUsage.list({
        where: { userId },
        orderBy: { date: 'desc' },
        limit: 30,
      })
      return rows.map((r: Record<string, unknown>) => ({
        id: r.id as string,
        userId: (r.userId ?? r.user_id) as string,
        date: r.date as string,
        messageCount: Number(r.messageCount ?? r.message_count ?? 0),
        imageCount: Number(r.imageCount ?? r.image_count ?? 0),
        planTier: (r.planTier ?? r.plan_tier ?? 'free') as string,
        createdAt: (r.createdAt ?? r.created_at ?? r.date) as string,
      })) as UsageDay[]
    },
    enabled: !!userId,
  })

  const totalMessages = history.reduce((s, d) => s + d.messageCount, 0)
  const totalImages = history.reduce((s, d) => s + d.imageCount, 0)
  const activeDays = history.filter(d => d.messageCount > 0 || d.imageCount > 0).length

  return { history, isLoading, totalMessages, totalImages, activeDays }
}
