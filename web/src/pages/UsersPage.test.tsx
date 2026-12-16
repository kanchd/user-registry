import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import type { Account } from '../api/session'
import { errorResponse, renderApp, sessionResponse, stubFetch, submitLogin, usersResponse } from '../test/helpers'

const grace = { id: 1, first_name: 'Grace', last_name: 'Hopper', date_of_birth: '1906-12-09' }
const ada = { id: 2, first_name: 'Ada', last_name: 'Lovelace', date_of_birth: '1815-12-10' }

async function openUsers(role: Account['role'], ...responses: Response[]) {
  const fetch = stubFetch(sessionResponse(role), ...responses)
  renderApp('/users')
  await submitLogin()
  await screen.findByRole('heading', { name: 'Users' })
  return fetch
}

it('lists users with the access token', async () => {
  const fetch = await openUsers('viewer', usersResponse([grace]))

  const row = await screen.findByRole('row', { name: /Grace/ })
  expect(within(row).getByText('Hopper')).toBeInTheDocument()
  expect(within(row).getByText(/9 Dec 1906/)).toBeInTheDocument()

  const [url, options] = fetch.mock.calls[1]
  expect(url).toBe('/api/v1/users?page=1')
  expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer a-token')
})

it('hides the create and edit controls from viewers', async () => {
  await openUsers('viewer', usersResponse([grace]))
  await screen.findByRole('table')

  expect(screen.queryByRole('button', { name: 'Add user' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Edit/ })).not.toBeInTheDocument()
})

it('lets an admin add a user', async () => {
  const fetch = await openUsers(
    'admin',
    usersResponse([grace]),
    Response.json({ data: ada }, { status: 201 }),
    usersResponse([grace, ada]),
  )
  await screen.findByRole('table')

  await userEvent.click(screen.getByRole('button', { name: 'Add user' }))
  await userEvent.type(screen.getByLabelText('First name'), 'Ada')
  await userEvent.type(screen.getByLabelText('Last name'), 'Lovelace')
  await userEvent.type(screen.getByLabelText('Date of birth'), '1815-12-10')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('row', { name: /Lovelace/ })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Saved Ada Lovelace.')
  expect(screen.queryByRole('form')).not.toBeInTheDocument()

  const [url, options] = fetch.mock.calls[2]
  expect(url).toBe('/api/v1/users')
  expect(options?.method).toBe('POST')
  expect(JSON.parse(String(options?.body))).toEqual({
    first_name: 'Ada',
    last_name: 'Lovelace',
    date_of_birth: '1815-12-10',
  })
})

it('lets an admin edit a user', async () => {
  const renamed = { ...grace, last_name: 'Murray' }
  const fetch = await openUsers(
    'admin',
    usersResponse([grace]),
    Response.json({ data: renamed }),
    usersResponse([renamed]),
  )

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Grace Hopper' }))
  expect(screen.getByLabelText('Date of birth')).toHaveValue('1906-12-09')
  await userEvent.clear(screen.getByLabelText('Last name'))
  await userEvent.type(screen.getByLabelText('Last name'), 'Murray')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('row', { name: /Murray/ })).toBeInTheDocument()
  expect(fetch.mock.calls[2][0]).toBe('/api/v1/users/1')
  expect(fetch.mock.calls[2][1]?.method).toBe('PATCH')
  expect(JSON.parse(String(fetch.mock.calls[2][1]?.body))).toEqual({ last_name: 'Murray' })
})

it('closes the form without saving when cancelled', async () => {
  const fetch = await openUsers('admin', usersResponse([grace]))

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Grace Hopper' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(screen.queryByRole('form')).not.toBeInTheDocument()
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('loads the right details when switching from one user to another', async () => {
  await openUsers('admin', usersResponse([grace, ada]))

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Grace Hopper' }))
  await userEvent.click(screen.getByRole('button', { name: 'Edit Ada Lovelace' }))

  expect(screen.getByLabelText('First name')).toHaveValue('Ada')
  expect(screen.getByLabelText('Last name')).toHaveValue('Lovelace')
})

it('shows validation errors beside the field and keeps the input', async () => {
  await openUsers(
    'admin',
    usersResponse([grace]),
    errorResponse(422, {
      code: 'validation_failed',
      message: 'Validation failed',
      fields: { date_of_birth: ["can't be in the future"] },
    }),
  )

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Grace Hopper' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  const field = screen.getByLabelText('Date of birth')
  await screen.findByText("can't be in the future")
  expect(field).toBeInvalid()
  expect(field).toHaveAccessibleDescription("can't be in the future")
  expect(screen.getByLabelText('First name')).toHaveValue('Grace')
})

it('shows why a save was refused', async () => {
  await openUsers(
    'admin',
    usersResponse([grace]),
    errorResponse(403, { code: 'forbidden', message: 'Admin access is required' }),
  )

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Grace Hopper' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Admin access is required')
})

it('moves between pages', async () => {
  const meta = { per_page: 1, total: 2 }
  const fetch = await openUsers('viewer', usersResponse([grace], meta), usersResponse([ada], { ...meta, page: 2 }))

  expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))

  expect(await screen.findByRole('row', { name: /Ada/ })).toBeInTheDocument()
  expect(fetch.mock.calls[2][0]).toBe('/api/v1/users?page=2')
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
})

it('keeps showing the current page number when the next page fails to load', async () => {
  const meta = { per_page: 1, total: 2 }
  await openUsers(
    'viewer',
    usersResponse([grace], meta),
    errorResponse(500, { code: 'server_error', message: 'Something broke' }),
    usersResponse([ada], { ...meta, page: 2 }),
  )

  await userEvent.click(await screen.findByRole('button', { name: 'Next' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Something broke')
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Ada/ })).toBeInTheDocument()
})

it('ignores a slow response for a page the user has left', async () => {
  const meta = { per_page: 1, total: 3 }
  const alan = { id: 3, first_name: 'Alan', last_name: 'Turing', date_of_birth: '1912-06-23' }
  const fetch = await openUsers('viewer', usersResponse([ada], { ...meta, page: 2 }))
  let finishSlowRequest!: (response: Response) => void
  fetch.mockReturnValueOnce(new Promise((resolve) => (finishSlowRequest = resolve)))
  fetch.mockResolvedValueOnce(usersResponse([alan], { ...meta, page: 3 }))

  await userEvent.click(await screen.findByRole('button', { name: 'Previous' }))
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByRole('row', { name: /Alan/ })
  await act(async () => finishSlowRequest(usersResponse([grace], meta)))

  expect(screen.getByRole('row', { name: /Alan/ })).toBeInTheDocument()
  expect(screen.queryByRole('row', { name: /Grace/ })).not.toBeInTheDocument()
})

it('opens the last page after adding a user', async () => {
  const meta = { per_page: 1, total: 1 }
  const fetch = await openUsers(
    'admin',
    usersResponse([grace], meta),
    Response.json({ data: ada }, { status: 201 }),
    usersResponse([ada], { per_page: 1, page: 2, total: 2 }),
  )
  await screen.findByRole('table')

  await userEvent.click(screen.getByRole('button', { name: 'Add user' }))
  await userEvent.type(screen.getByLabelText('First name'), 'Ada')
  await userEvent.type(screen.getByLabelText('Last name'), 'Lovelace')
  await userEvent.type(screen.getByLabelText('Date of birth'), '1815-12-10')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
  expect(fetch.mock.calls.slice(3).map(([url]) => url)).toEqual(['/api/v1/users?page=2'])
})

it('can retry when the list fails to load', async () => {
  await openUsers(
    'viewer',
    errorResponse(500, { code: 'server_error', message: 'Something broke' }),
    usersResponse([grace]),
  )

  expect(await screen.findByRole('alert')).toHaveTextContent('Something broke')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('row', { name: /Grace/ })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('says when there are no users', async () => {
  await openUsers('viewer', usersResponse())

  expect(await screen.findByText('No users yet.')).toBeInTheDocument()
})
