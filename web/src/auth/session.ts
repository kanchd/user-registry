import { request } from '../api/request'

export interface Account {
  email: string
  role: 'viewer' | 'admin'
}

export interface Session {
  token: string
  account: Account
}

interface SessionResponse {
  access_token: string
  account: Account
}

export async function createSession(email: string, password: string): Promise<Session> {
  const { access_token, account } = await request<SessionResponse>('/session', {
    method: 'POST',
    body: { email, password },
  })

  return { token: access_token, account }
}
