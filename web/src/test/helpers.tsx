import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { App } from '../App'
import { AuthProvider } from '../context/AuthProvider'
import type { Account } from '../api/session'

export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

export function stubFetch(...responses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>()
  responses.forEach((response) => fetch.mockResolvedValueOnce(response))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

export function sessionResponse(role: Account['role'] = 'admin') {
  return Response.json({ access_token: 'a-token', account: { email: `${role}@example.com`, role } }, { status: 201 })
}

export function usersResponse(data: unknown[] = [], meta = {}) {
  return Response.json({ data, meta: { page: 1, per_page: 25, total: data.length, ...meta } })
}

export function errorResponse(status: number, error: { code: string; message: string; fields?: object }) {
  return Response.json({ error }, { status })
}

export async function submitLogin() {
  await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'demo-password')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}
