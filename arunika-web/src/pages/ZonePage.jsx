import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ComfortBars from '../components/ComfortBars.jsx'
import MeetupCard from '../components/MeetupCard.jsx'
import ReportForm from '../components/ReportForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useMeetupActions from '../hooks/useMeetupActions.js'
import { api } from '../lib/api'
import { CATEGORY_LABEL, formatDate } from '../lib/format'

export default function ZonePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [zone, setZone] = useState(null)
  const [joinedIds, setJoinedIds] = useState(new Set())
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [checkingIn, setCheckingIn] = useState(false)

  const load = useCallback(async () => {
    try {
      setZone(await api(`/quiet-zones/${id}`))
      setError('')
    } catch (err) {
      setError(err.status === 404 ? 'Zona tidak ditemukan.' : err.message)
    }
  }, [id])

  const loadJoined = useCallback(async () => {
    if (!user) {
      setJoinedIds(new Set())
      return
    }
    try {
      const page = await api('/me/meetups')
      setJoinedIds(new Set(page.data.map((m) => m.id)))
    } catch {
      /* daftar sesi yang diikuti tidak kritis */
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadJoined()
  }, [loadJoined])

  const actions = useMeetupActions(async () => {
    await Promise.all([load(), loadJoined()])
  })

  async function checkIn() {
    setCheckingIn(true)
    setNotice('')
    try {
      await api('/check-ins', { method: 'POST', body: { quiet_zone_id: zone.id } })
      navigate('/session')
    } catch (err) {
      if (err.status === 409) navigate('/session') // sudah ada check-in aktif
      else setNotice(err.message)
    } finally {
      setCheckingIn(false)
    }
  }

  if (error) return <p role="alert" className="py-10 text-center text-clay">{error}</p>
  if (!zone) return <p className="py-10 text-center text-muted">Memuat…</p>

  return (
    <div className="space-y-6">
      <Link to="/peta" className="text-sm text-muted hover:underline">← Kembali ke peta</Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{CATEGORY_LABEL[zone.category] || zone.category}</p>
          <h1 className="text-3xl font-semibold">{zone.name}</h1>
          {zone.address && <p className="mt-1 text-muted">{zone.address}</p>}
          {zone.description && <p className="mt-3 max-w-xl">{zone.description}</p>}
        </div>

        {user ? (
          <button
            type="button"
            onClick={checkIn}
            disabled={checkingIn}
            className="rounded-full bg-sage-deep px-5 py-2.5 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60"
          >
            Check-in di sini
          </button>
        ) : (
          <Link to="/login" className="rounded-full bg-sun px-5 py-2.5 text-sm font-medium text-ink hover:bg-sun/80">
            Masuk untuk check-in
          </Link>
        )}
      </header>

      {(notice || actions.error) && <p role="alert" className="text-sm text-clay">{notice || actions.error}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-paper p-5">
          <h2 className="text-xl font-semibold">Kenyamanan sensorik</h2>
          <p className="mb-4 text-sm text-muted">Dari {zone.reports_count} laporan pengguna.</p>
          <ComfortBars noise={zone.avg_noise} crowd={zone.avg_crowd} lighting={zone.avg_lighting} />
          <p className="mt-4 text-xs text-muted">
            Data awal pada prototipe ini berupa simulasi untuk demo. Angka akan terus diperbarui oleh laporan pengguna.
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-5">
          <h2 className="text-xl font-semibold">Bagaimana suasana di sini?</h2>
          <p className="mb-4 text-sm text-muted">Bantu pengguna lain memilih tempat yang pas.</p>
          {user ? (
            <ReportForm zoneId={zone.id} onDone={() => { setNotice(''); load() }} />
          ) : (
            <p className="text-sm">
              <Link to="/login" className="font-medium text-sage-deep underline">Masuk</Link> untuk mengirim laporan.
            </p>
          )}
        </section>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Pertemuan santai di sini</h2>
          {user ? (
            <Link to={`/meetups?zone=${zone.id}`} className="rounded-full bg-sun px-4 py-1.5 text-sm font-medium text-ink hover:bg-sun/80">
              Buat sesi di zona ini
            </Link>
          ) : (
            <Link to="/login" className="text-sm font-medium text-sage-deep underline">Masuk untuk membuat sesi</Link>
          )}
        </div>

        {zone.upcoming_meetups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
            Belum ada sesi yang dijadwalkan di sini.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {zone.upcoming_meetups.map((m) => (
              <MeetupCard
                key={m.id}
                meetup={m}
                canAct={Boolean(user)}
                isHost={user?.id === m.host_id}
                joined={joinedIds.has(m.id)}
                busy={actions.busy}
                onJoin={actions.join}
                onLeave={actions.leave}
                onCancel={actions.cancel}
                onCheckIn={actions.checkIn}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Laporan terbaru</h2>
        {zone.latest_reports.length === 0 ? (
          <p className="text-sm text-muted">Belum ada laporan.</p>
        ) : (
          <ul className="space-y-2">
            {zone.latest_reports.map((r) => (
              <li key={r.id} className="rounded-xl border border-line bg-paper px-4 py-3 text-sm">
                <span className="font-medium">{r.user?.name || 'Pengguna'}</span>
                <span className="text-muted"> · {formatDate(r.created_at)} · bising {r.noise_level}, ramai {r.crowd_level}, terang {r.lighting_level}</span>
                {r.note && <p className="mt-1">{r.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
