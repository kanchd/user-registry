import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export function Layout() {
  const { session, logOut } = useAuth()

  return (
    <>
      <header className="topbar">
        <strong>User Registry</strong>
        <nav aria-label="Main">
          <NavLink to="/users">Users</NavLink>
        </nav>
        {session && (
          <div className="account">
            <span>
              {session.account.email} ({session.account.role})
            </span>
            <button type="button" className="secondary" onClick={logOut}>
              Log out
            </button>
          </div>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}
