import type { User } from '../../api/users'
import { Table, type Column } from '../Table'

// The API sends a plain date. Formatting it in UTC stops it shifting a day in other time zones.
const dateFormat = new Intl.DateTimeFormat('en-AU', { dateStyle: 'medium', timeZone: 'UTC' })

const userColumns: Column<User>[] = [
  { header: 'First name', cell: (user) => user.first_name },
  { header: 'Last name', cell: (user) => user.last_name },
  { header: 'Date of birth', cell: (user) => dateFormat.format(new Date(user.date_of_birth)) },
]

function editColumn(onEdit: (user: User) => void): Column<User> {
  return {
    header: 'Actions',
    cell: (user) => (
      <button
        type="button"
        className="secondary"
        aria-label={`Edit ${user.first_name} ${user.last_name}`}
        onClick={() => onEdit(user)}
      >
        Edit
      </button>
    ),
  }
}

interface UsersTableProps {
  users: User[]
  onEdit?: (user: User) => void
}

export function UsersTable({ users, onEdit }: UsersTableProps) {
  const columns = onEdit ? [...userColumns, editColumn(onEdit)] : userColumns

  return <Table columns={columns} rows={users} emptyMessage="No users yet." />
}
