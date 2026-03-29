import { useState, useEffect } from 'react'
import { blink } from '../blink/client'

export interface AuthUser {
  id: string
  email: string
  displayName?: string
  avatarUrl?: string
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = blink.auth.onAuthStateChanged((state) => {
      if (state.user) {
        const u = state.user as Record<string, unknown>
        setUser({
          id: u.id as string,
          email: u.email as string,
          displayName: (u.displayName ?? u.display_name) as string | undefined,
          // Blink auth stores the avatar under `avatar` or `avatarUrl`
          avatarUrl: (u.avatar ?? u.avatarUrl ?? u.avatar_url) as string | undefined,
        })
      } else {
        setUser(null)
      }
      if (!state.isLoading) setIsLoading(false)
    })
    return unsubscribe
  }, [])

  const login = () => blink.auth.login(window.location.href)
  const logout = () => blink.auth.logout()

  /** Re-fetches the current user from the auth service and updates local state. */
  const refreshUser = async () => {
    try {
      const me = await blink.auth.me() as Record<string, unknown> | null
      if (me) {
        setUser({
          id: me.id as string,
          email: me.email as string,
          displayName: (me.displayName ?? me.display_name) as string | undefined,
          avatarUrl: (me.avatar ?? me.avatarUrl ?? me.avatar_url) as string | undefined,
        })
      }
    } catch { /* non-fatal */ }
  }

  return { user, isLoading, login, logout, refreshUser }
}
