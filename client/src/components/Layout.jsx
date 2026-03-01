import React from 'react'
import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = () => {
    signOut()
    navigate('/login')
  }

  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
          <h1>Bquest</h1>
        </Link>
        <nav>
<Link to="/" className="btn btn-ghost">Inventory</Link>
          <Link to="/scan" className="btn btn-ghost">Scan</Link>
          <Link to="/tags" className="btn btn-ghost">Tags</Link>
          <Link to="/items/new" className="btn btn-primary">Add item</Link>
          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            {user?.email}
          </span>
          <button type="button" className="btn btn-secondary" onClick={handleSignOut}>
            Sign out
          </button>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
