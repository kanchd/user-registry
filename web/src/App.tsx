import { Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './auth/LoginPage'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { UsersPage } from './features/users/UsersPage'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/users" element={<UsersPage />} />
          <Route path="*" element={<Navigate to="/users" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
