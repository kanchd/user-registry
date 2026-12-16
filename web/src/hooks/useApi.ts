import { useCallback } from 'react'
import { ApiError, request, type Api } from '../api/request'
import { useAuth } from './useAuth'

export function useApi(): Api {
  const { session, expireSession } = useAuth()
  const token = session?.token

  return useCallback<Api>(
    async (path, options) => {
      try {
        return await request(path, { ...options, token })
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) expireSession()
        throw error
      }
    },
    [token, expireSession],
  )
}
