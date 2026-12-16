import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../api/request'
import { useApi } from '../../hooks/useApi'
import { TextField } from '../TextField'
import { createUser, updateUser, type User, type UserInput } from '../../api/users'

function changedFields(user: User, input: UserInput): Partial<UserInput> {
  const fields = Object.keys(input) as (keyof UserInput)[]

  return Object.fromEntries(fields.filter((field) => input[field] !== user[field]).map((field) => [field, input[field]]))
}

interface UserFormProps {
  user?: User
  onSaved: (user: User) => void
  onCancel: () => void
}

export function UserForm({ user, onSaved, onCancel }: UserFormProps) {
  const api = useApi()
  const [error, setError] = useState<ApiError | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const input: UserInput = {
      first_name: String(form.get('first_name')),
      last_name: String(form.get('last_name')),
      date_of_birth: String(form.get('date_of_birth')),
    }

    setError(null)
    setSaving(true)
    try {
      onSaved(user ? await updateUser(api, user.id, changedFields(user, input)) : await createUser(api, input))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setError(error)
    } finally {
      setSaving(false)
    }
  }

  const title = user ? `Edit ${user.first_name} ${user.last_name}` : 'Add user'

  return (
    <form className="card" aria-label={title} onSubmit={handleSubmit}>
      <h2>{title}</h2>
      {error && error.status !== 422 && (
        <p className="alert" role="alert">
          {error.message}
        </p>
      )}
      <TextField
        label="First name"
        name="first_name"
        defaultValue={user?.first_name}
        errors={error?.fields.first_name}
        maxLength={100}
        required
        autoFocus
      />
      <TextField
        label="Last name"
        name="last_name"
        defaultValue={user?.last_name}
        errors={error?.fields.last_name}
        maxLength={100}
        required
      />
      <TextField
        label="Date of birth"
        name="date_of_birth"
        type="date"
        defaultValue={user?.date_of_birth}
        errors={error?.fields.date_of_birth}
        required
      />
      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
