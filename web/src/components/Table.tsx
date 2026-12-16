import type { ReactNode } from 'react'

export interface Column<Row> {
  header: string
  cell: (row: Row) => ReactNode
}

interface TableProps<Row> {
  columns: Column<Row>[]
  rows: Row[]
  emptyMessage: string
}

export function Table<Row extends { id: number }>({ columns, rows, emptyMessage }: TableProps<Row>) {
  if (rows.length === 0) return <p>{emptyMessage}</p>

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map(({ header }) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(({ header, cell }) => (
                <td key={header}>{cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
