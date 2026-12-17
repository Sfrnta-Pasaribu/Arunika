import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from './Avatar.jsx'

const navClass = ({ isActive }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
    isActive
      ? 'bg-sage-deep text-white shadow-xs'
      : 'text-ink/80 hover:bg-line/55 hover:text-ink'
  }`

function LogoMark({ size = 'md' }) {
  const dimensions = size === 'sm' ? { width: 20, height: 18 } : { width: 34, height: 32 }

  return (
    <svg
      width={dimensions.width}
      height={dimensions.height}
      viewBox="0 0 40 36"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      {/* Setengah matahari terbit & 3 sinar */}
      <g className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
        <path d="M5 26 A15 15 0 0 1 35 26 Z" className="fill-sun" />
        <g strokeWidth="2.4" strokeLinecap="round" className="stroke-sun">
          <line x1="20" y1="6.5" x2="20" y2="2.5" />
          <line x1="6.6" y1="12.6" x2="3.8" y2="9.8" />
          <line x1="33.4" y1="12.6" x2="36.2" y2="9.8" />
        </g>
      </g>
      {/* Garis horizon dan pantulan lembut */}
      <line x1="2.5" y1="26" x2="37.5" y2="26" strokeWidth="2.8" strokeLinecap="round" className="stroke-sage-deep" />
      <line x1="9.5" y1="31.5" x2="30.5" y2="31.5" strokeWidth="2" strokeLinecap="round" opacity="0.45" className="stroke-sage-deep" />
    </svg>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [pending, setPending] = useState(0)

  const loadPending = useCallback(() => {
    if (!user?.is_admin) {
      setPending(0)
      return
    }
    api('/admin/zones', { params: { status: 'pending' } })
      .then((res) => setPending(res.counts.pending))
      .catch(() => setPending(0))
  }, [user?.is_admin])

  useEffect(() => {
    loadPending()
    window.addEventListener('arunika:zones-moderated', loadPending)
    return () => window.removeEventListener('arunika:zones-moderated', loadPending)
  }, [loadPending])

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[1000] border-b border-white/75 bg-white/65 shadow-[0_6px_24px_-12px_rgba(36,48,44,0.12)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3 sm:px-6">
          <Link
            to={user?.is_admin ? '/admin' : '/'}
            aria-label="ARUNIKA Beranda"
            className="group flex items-center gap-2.5 rounded-full py-0.5 pr-1 transition-opacity hover:opacity-90"
          >
            <LogoMark />
            <span className="font-display text-xl font-semibold tracking-wide text-ink">ARUNIKA</span>
          </Link>

          <nav
            className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/80 bg-white/60 p-1 shadow-[0_2px_10px_-6px_rgba(36,48,44,0.1)] sm:rounded-full"
            aria-label="Navigasi utama"
          >
            {user?.is_admin ? (
              <>
                <NavLink to="/admin" className={navClass}>
                  Dashboard
                  {pending > 0 && (
                    <span className="ml-1.5 rounded-full bg-clay px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {pending}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/peta" className={navClass}>
                  Peta
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" end className={navClass}>
                  Beranda
                </NavLink>
                <NavLink to="/peta" className={navClass}>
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
                    <NavLink to={`/profil/${user.id}`} className={navClass}>
                      Profil
                    </NavLink>
                  </>
                )}
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 text-sm">
            {user ? (
              <>
                {user.is_admin ? (
                  <span className="hidden items-center gap-2 rounded-full bg-sun/25 px-3 py-1 text-xs font-semibold text-sun-deep ring-1 ring-sun/40 sm:inline-flex">
                    {user.name.split(' ')[0].toLowerCase() === 'admin' ? 'Admin' : `Admin · ${user.name.split(' ')[0]}`}
                  </span>
                ) : (
                  <Link
                    to={`/profil/${user.id}`}
                    className="hidden items-center gap-2 rounded-full bg-paper/80 py-1 pr-3 pl-1 text-xs font-medium text-muted ring-1 ring-line/70 transition-colors hover:text-ink sm:inline-flex"
                  >
                    <Avatar name={user.name} url={user.avatar_url} className="h-6 w-6 text-[10px]" />
                    Halo, {user.name.split(' ')[0]}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await logout()
                    navigate('/')
                  }}
                  className="cursor-pointer rounded-full border border-line bg-paper px-3.5 py-1.5 font-medium text-ink shadow-xs transition-all duration-200 hover:border-sage/50 hover:bg-line/50 active:scale-[0.98]"
                >
                  Keluar
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-1.5 font-medium text-ink/85 transition-colors duration-200 hover:bg-line/55 hover:text-ink"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-sun px-4 py-1.5 font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 hover:shadow-sm active:scale-[0.98]"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-line/80 bg-paper/55 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-muted sm:flex-row sm:gap-2.5">
          <LogoMark size="sm" />
          <span>ARUNIKA · Awali hari dengan lebih bermakna</span>
        </div>
      </footer>
    </div>
  )
}