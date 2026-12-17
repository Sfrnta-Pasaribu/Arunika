import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/** Halaman khusus pengguna biasa: admin dialihkan ke dashboard admin. */
export default function UserOnly({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="py-10 text-center text-muted">Memuat…</p>
  if (user?.is_admin) return <Navigate to="/admin" replace />
  return children
}
