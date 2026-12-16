import { createContext, useContext } from 'react'
import type { Session } from './session'

interface AuthContextValue {
  session: Session | null
  logIn: (email: string, password: string) => Promise<void>
  logOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')

  return context
}
