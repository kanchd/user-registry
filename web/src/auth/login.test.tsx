import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { renderApp, stubFetch } from '../test/helpers'

const sessionResponse = {
  access_token: 'a-token',
  account: { email: 'admin@example.com', role: 'admin' },
}

async function submitLogin() {
  await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'demo-password')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

it('sends visitors to the login page', () => {
  renderApp('/users')

  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Users' })).not.toBeInTheDocument()
})

it('logs in and opens the users page', async () => {
  const fetch = stubFetch()
  fetch.mockResolvedValueOnce(Response.json(sessionResponse, { status: 201 }))
  renderApp('/users')

  await submitLogin()

  expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument()
  expect(screen.getByText('admin@example.com (admin)')).toBeInTheDocument()

  const [url, options] = fetch.mock.calls[0]
  expect(url).toBe('/api/v1/session')
  expect(options).toMatchObject({
    method: 'POST',
    body: JSON.stringify({ email: 'admin@example.com', password: 'demo-password' }),
  })
})

it('keeps the token out of browser storage', async () => {
  stubFetch().mockResolvedValueOnce(Response.json(sessionResponse, { status: 201 }))
  renderApp()

  await submitLogin()
  await screen.findByRole('heading', { name: 'Users' })

  expect(localStorage).toHaveLength(0)
  expect(sessionStorage).toHaveLength(0)
})

it('shows why a login failed and lets the user try again', async () => {
  stubFetch().mockResolvedValueOnce(
    Response.json(
      { error: { code: 'invalid_credentials', message: 'Email or password is incorrect' } },
      { status: 401 },
    ),
  )
  renderApp()

  await submitLogin()

  expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect')
  expect(screen.getByLabelText('Email')).toHaveValue('admin@example.com')
  expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
})

it('explains when the server cannot be reached', async () => {
  stubFetch().mockRejectedValueOnce(new TypeError('Failed to fetch'))
  renderApp()

  await submitLogin()

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server')
})

it('handles an error response that is not JSON', async () => {
  stubFetch().mockResolvedValueOnce(new Response('<h1>Bad Gateway</h1>', { status: 502 }))
  renderApp()

  await submitLogin()

  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
})

it('returns to the login page after logging out', async () => {
  stubFetch().mockResolvedValueOnce(Response.json(sessionResponse, { status: 201 }))
  renderApp()
  await submitLogin()

  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
})
