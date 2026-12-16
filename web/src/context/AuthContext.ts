import { createContext } from 'react'
import type { Session } from '../api/session'

export interface AuthContextValue {
  session: Session | null
  expired: boolean
  logIn: (email: string, password: string) => Promise<void>
  logOut: () => void
  expireSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
