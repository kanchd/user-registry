export type FieldErrors = Record<string, string[]>

export interface Paginated<T> {
  data: T[]
  meta: { page: number; per_page: number; total: number }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: FieldErrors

  constructor(status: number, code: string, message: string, fields: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH'
  body?: unknown
  token?: string
}

export type Api = <T>(path: string, options?: Omit<RequestOptions, 'token'>) => Promise<T>

export async function request<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, { method, headers, body: JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the server. Check your connection and try again.')
  }

  const payload = await response.json().catch(() => null)
  if (response.ok && payload) return payload as T

  throw new ApiError(
    response.status,
    payload?.error?.code ?? 'unexpected_response',
    payload?.error?.message ?? 'Something went wrong. Please try again.',
    payload?.error?.fields,
  )
}
