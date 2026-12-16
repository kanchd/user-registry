import { Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './pages/LoginPage'
import { RequireAuth } from './components/RequireAuth'
import { Layout } from './components/Layout'
import { UsersPage } from './pages/UsersPage'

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
