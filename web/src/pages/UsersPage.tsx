import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Pagination } from '../components/Pagination'
import { UserForm } from '../components/users/UserForm'
import { UsersTable } from '../components/users/UsersTable'
import { useUsers } from '../hooks/useUsers'
import type { User } from '../api/users'

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; user: User }

export function UsersPage() {
  const { session } = useAuth()
  const isAdmin = session?.account.role === 'admin'
  const [page, setPage] = useState(1)
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [notice, setNotice] = useState('')
  const { users, error, reload } = useUsers(page)

  function openForm(next: FormState) {
    setNotice('')
    setForm(next)
  }

  function goToPage(next: number) {
    setPage(next)
    reload()
  }

  function handleSaved(user: User) {
    // New users sort last, so show the page they land on.
    if (form.mode === 'create' && users) setPage(Math.ceil((users.meta.total + 1) / users.meta.per_page))
    setForm({ mode: 'closed' })
    setNotice(`Saved ${user.first_name} ${user.last_name}.`)
    reload()
  }

  return (
    <div className="stack">
      <div className="page-header">
        <h1>Users</h1>
        {isAdmin && form.mode === 'closed' && (
          <button type="button" onClick={() => openForm({ mode: 'create' })}>
            Add user
          </button>
        )}
      </div>

      <p role="status">{notice}</p>

      {form.mode !== 'closed' && (
        <UserForm
          key={form.mode === 'edit' ? form.user.id : 'new'}
          user={form.mode === 'edit' ? form.user : undefined}
          onSaved={handleSaved}
          onCancel={() => openForm({ mode: 'closed' })}
        />
      )}

      {error && (
        <div className="alert" role="alert">
          {error}{' '}
          <button type="button" className="secondary" onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {!users && !error && <p>Loading…</p>}

      {users && (
        <>
          <UsersTable
            users={users.data}
            onEdit={isAdmin ? (user) => openForm({ mode: 'edit', user }) : undefined}
          />
          <Pagination
            page={users.meta.page}
            pageCount={Math.ceil(users.meta.total / users.meta.per_page)}
            onChange={goToPage}
          />
        </>
      )}
    </div>
  )
}
