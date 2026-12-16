import type { Api, Paginated } from './request'

export interface UserInput {
  first_name: string
  last_name: string
  date_of_birth: string
}

export interface User extends UserInput {
  id: number
}

export function listUsers(api: Api, page: number) {
  return api<Paginated<User>>(`/users?page=${page}`)
}

export async function createUser(api: Api, input: UserInput) {
  const { data } = await api<{ data: User }>('/users', { method: 'POST', body: input })
  return data
}

export async function updateUser(api: Api, id: number, changes: Partial<UserInput>) {
  const { data } = await api<{ data: User }>(`/users/${id}`, { method: 'PATCH', body: changes })
  return data
}
