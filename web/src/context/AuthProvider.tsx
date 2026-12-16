import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './AuthContext'
import { createSession, type Session } from '../api/session'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Kept in memory only, so an injected script can't read the token from storage.
  const [session, setSession] = useState<Session | null>(null)
  const [expired, setExpired] = useState(false)

  const logIn = useCallback(async (email: string, password: string) => {
    setSession(await createSession(email, password))
    setExpired(false)
  }, [])

  const logOut = useCallback(() => setSession(null), [])

  const expireSession = useCallback(() => {
    setSession(null)
    setExpired(true)
  }, [])

  const value = useMemo(
    () => ({ session, expired, logIn, logOut, expireSession }),
    [session, expired, logIn, logOut, expireSession],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
