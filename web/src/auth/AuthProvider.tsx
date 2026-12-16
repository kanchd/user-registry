import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './AuthContext'
import { createSession, type Session } from './session'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Kept in memory only, so an injected script can't read the token from storage.
  const [session, setSession] = useState<Session | null>(null)

  const logIn = useCallback(async (email: string, password: string) => {
    setSession(await createSession(email, password))
  }, [])
  const logOut = useCallback(() => setSession(null), [])

  const value = useMemo(() => ({ session, logIn, logOut }), [session, logIn, logOut])

  return <AuthContext value={value}>{children}</AuthContext>
}
