import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (isRegister) await register(form.name, form.email, form.password)
      else await login(form.email, form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2'

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-semibold">{isRegister ? 'Mulai perjalananmu' : 'Selamat datang kembali'}</h1>
      <p className="mt-1 text-sm text-muted">
        {isRegister ? 'Buat akun untuk check-in, melapor, dan bergabung di sesi.' : 'Masuk untuk melanjutkan jedamu.'}
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {isRegister && (
          <div>
            <label htmlFor="name" className="text-sm font-medium">Nama</label>
            <input id="name" required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} className={input} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="text-sm font-medium">Email</label>
          <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} className={input} />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium">Kata sandi</label>
          <input
            id="password"
            type="password"
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={set('password')}
            className={input}
          />
          {isRegister && <p className="mt-1 text-xs text-muted">Minimal 8 karakter.</p>}
        </div>

        {error && <p role="alert" className="text-sm text-clay">{error}</p>}

        <button type="submit" disabled={busy} className="w-full rounded-full bg-sage-deep px-4 py-2.5 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60">
          {busy ? 'Memproses…' : isRegister ? 'Daftar' : 'Masuk'}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">
        {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
        <Link to={isRegister ? '/login' : '/register'} state={location.state} className="font-medium text-sage-deep underline">
          {isRegister ? 'Masuk' : 'Daftar'}
        </Link>
      </p>
    </div>
  )
}
