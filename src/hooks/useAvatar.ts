/**
 * useAvatar
 *
 * Handles profile picture upload + persistence.
 * - Uploads to blink.storage under avatars/{userId}-{ts}.{ext}
 * - Saves publicUrl to blink.auth via updateMe({ avatar })
 * - Exposes upload progress (0-100) and error state
 */
import { useState, useCallback } from 'react'
import { blink } from '../blink/client'

interface UseAvatarReturn {
  uploading: boolean
  progress: number
  uploadAvatar: (file: File) => Promise<string | null>
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export function useAvatar(userId: string | undefined): UseAvatarReturn {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadAvatar = useCallback(
    async (file: File): Promise<string | null> => {
      if (!userId) return null

      if (!ACCEPTED.includes(file.type)) {
        throw new Error('Please choose a JPEG, PNG, WebP, or GIF image.')
      }
      if (file.size > MAX_BYTES) {
        throw new Error('Image must be under 5 MB.')
      }

      setUploading(true)
      setProgress(0)

      try {
        const ext = file.name.split('.').pop() ?? 'jpg'
        const path = `avatars/${userId}-${Date.now()}.${ext}`

        const { publicUrl } = await blink.storage.upload(file, path, {
          onProgress: (pct) => setProgress(pct),
        })

        // Persist to auth user profile
        await blink.auth.updateMe({ avatar: publicUrl } as Parameters<typeof blink.auth.updateMe>[0])

        setProgress(100)
        return publicUrl
      } finally {
        setUploading(false)
      }
    },
    [userId]
  )

  return { uploading, progress, uploadAvatar }
}
