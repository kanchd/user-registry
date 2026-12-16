import { useCallback, useEffect, useState } from 'react'
import type { Paginated } from '../api/request'
import { useApi } from './useApi'
import { listUsers, type User } from '../api/users'

export function useUsers(page: number) {
  const api = useApi()
  const [users, setUsers] = useState<Paginated<User> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false

    listUsers(api, page).then(
      (result) => {
        if (ignore) return
        setUsers(result)
        setError(null)
      },
      (reason: Error) => {
        if (!ignore) setError(reason.message)
      },
    )

    return () => {
      ignore = true
    }
  }, [api, page, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  return { users, error, reload }
}
