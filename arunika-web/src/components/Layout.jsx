import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const navClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-sage-deep text-white' : 'text-ink hover:bg-line/60'
  }`

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[1000] border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span aria-hidden="true" className="h-6 w-6 rounded-full bg-gradient-to-br from-sun to-clay" />
            <span className="font-display text-xl font-semibold tracking-wide">ARUNIKA</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-1" aria-label="Navigasi utama">
            <NavLink to="/" end className={navClass}>
              Peta
            </NavLink>
            <NavLink to="/meetups" className={navClass}>
              Pertemuan
            </NavLink>
            {user && (
              <>
                <NavLink to="/session" className={navClass}>
                  Jeda layar
                </NavLink>
                <NavLink to="/progress" className={navClass}>
                  Perkembangan
                </NavLink>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 text-sm">
            {user ? (
              <>
                <span className="hidden text-muted sm:inline">Halo, {user.name.split(' ')[0]}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await logout()
                    navigate('/')
                  }}
                  className="rounded-full border border-line px-3 py-1.5 font-medium hover:bg-line/60"
                >
                  Keluar
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-full px-3 py-1.5 font-medium hover:bg-line/60">
                  Masuk
                </Link>
                <Link to="/register" className="rounded-full bg-sun px-3 py-1.5 font-medium text-ink hover:bg-sun/80">
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-line py-4 text-center text-xs text-muted">
        ARUNIKA · Awali hari dengan lebih bermakna
      </footer>
    </div>
  )
}
