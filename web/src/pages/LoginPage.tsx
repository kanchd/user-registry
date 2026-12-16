import { useState, type SubmitEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ApiError } from '../api/request'
import { TextField } from '../components/TextField'
import { useAuth } from '../hooks/useAuth'

export function LoginPage() {
  const { session, expired, logIn } = useAuth()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session) return <Navigate to={location.state?.from ?? '/'} replace />

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setError(null)
    setSubmitting(true)
    try {
      await logIn(String(form.get('email')), String(form.get('password')))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login">
      <h1>User Registry</h1>
      {expired && <p role="status">Your session has expired. Please log in again.</p>}
      <form className="card" onSubmit={handleSubmit}>
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        <TextField label="Email" name="email" type="email" autoComplete="username" required />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </main>
  )
}
