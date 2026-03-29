/**
 * useSavedImages
 *
 * Manages the saved_images table using explicit snake_case field names
 * via blink.db.table() to avoid any camelCase conversion issues.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { blink } from '../blink/client'
import { generateId } from '../lib/utils'

export interface SavedImage {
  id: string
  userId: string
  imageUrl: string
  prompt?: string
  model?: string
  conversationId?: string
  createdAt: string
}

type RawRow = Record<string, unknown>

function normalize(row: RawRow): SavedImage {
  return {
    id:             String(row.id ?? ''),
    userId:         String(row.user_id ?? row.userId ?? ''),
    imageUrl:       String(row.image_url ?? row.imageUrl ?? ''),
    prompt:         row.prompt ? String(row.prompt) : undefined,
    model:          row.model  ? String(row.model)  : undefined,
    conversationId: (row.conversation_id ?? row.conversationId)
                      ? String(row.conversation_id ?? row.conversationId)
                      : undefined,
    createdAt:      String(row.created_at ?? row.createdAt ?? ''),
  }
}

/** Direct table accessor using snake_case — avoids SDK camelCase mapping bugs */
const db = () => blink.db.table<RawRow>('saved_images')

export function useSavedImages(userId: string | undefined) {
  const qc = useQueryClient()
  const QK = ['savedImages', userId] as const

  // ── List ──────────────────────────────────────────────────────────────────
  const { data: savedImages = [], isLoading, refetch: refetchSavedImages } = useQuery({
    queryKey: QK,
    queryFn: async () => {
      if (!userId) return []
      const rows = await db().list({
        where: { user_id: userId } as RawRow,
        orderBy: { created_at: 'desc' } as RawRow,
        limit: 200,
      })
      return (rows as RawRow[]).map(normalize)
    },
    enabled: !!userId,
  })

  // ── Create ─────────────────────────────────────────────────────────────────
  const saveImage = useMutation({
    mutationFn: async ({
      imageUrl,
      prompt,
      model,
      conversationId,
    }: {
      imageUrl: string
      prompt?: string
      model?: string
      conversationId?: string
    }) => {
      if (!userId) throw new Error('Not authenticated')
      const now = new Date().toISOString()
      const record = await db().create({
        id:              generateId(),
        user_id:         userId,
        image_url:       imageUrl,
        prompt:          prompt         ?? null,
        model:           model          ?? null,
        conversation_id: conversationId ?? null,
        created_at:      now,
      } as RawRow)
      return normalize(record as RawRow)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
    onError: (err) => console.error('[useSavedImages] create failed:', err),
  })

  // ── Delete ─────────────────────────────────────────────────────────────────
  const deleteSavedImage = useMutation({
    mutationFn: async (id: string) => {
      await db().delete(id)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
    onError: (err) => console.error('[useSavedImages] delete failed:', err),
  })

  return {
    savedImages,
    isLoading,
    saveImage,
    deleteSavedImage,
    refetchSavedImages,
  }
}
