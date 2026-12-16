import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ComfortBars from '../components/ComfortBars.jsx'
import MeetupCard from '../components/MeetupCard.jsx'
import ReportForm from '../components/ReportForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'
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
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setZone(await api(`/quiet-zones/${id}`))
      setError('')
    } catch (err) {
      setError(err.status === 404 ? 'Zona tidak ditemukan.' : err.message)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!user) {
      setJoinedIds(new Set())
      return
    }
    api('/me/meetups')
      .then((page) => setJoinedIds(new Set(page.data.map((m) => m.id))))
      .catch(() => {})
  }, [user])

  async function checkIn() {
    setBusy(true)
    setNotice('')
    try {
      await api('/check-ins', { method: 'POST', body: { quiet_zone_id: zone.id } })
      navigate('/session')
    } catch (err) {
      if (err.status === 409) navigate('/session') // sudah ada check-in aktif
      else setNotice(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleMeetup(meetup, join) {
    setBusy(true)
    setNotice('')
    try {
      await api(`/meetups/${meetup.id}/${join ? 'join' : 'leave'}`, { method: join ? 'POST' : 'DELETE' })
      setJoinedIds((prev) => {
        const next = new Set(prev)
        if (join) next.add(meetup.id)
        else next.delete(meetup.id)
        return next
      })
      await load()
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <p role="alert" className="py-10 text-center text-clay">{error}</p>
  if (!zone) return <p className="py-10 text-center text-muted">Memuat…</p>

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-muted hover:underline">← Kembali ke peta</Link>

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
            disabled={busy}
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

      {notice && <p role="alert" className="text-sm text-clay">{notice}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-paper p-5">
          <h2 className="text-xl font-semibold">Kenyamanan sensorik</h2>
          <p className="mb-4 text-sm text-muted">Dari {zone.reports_count} laporan pengguna.</p>
          <ComfortBars noise={zone.avg_noise} crowd={zone.avg_crowd} lighting={zone.avg_lighting} />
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
        <h2 className="mb-3 text-xl font-semibold">Pertemuan santai di sini</h2>
        {zone.upcoming_meetups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
            Belum ada sesi yang dijadwalkan. <Link to="/meetups" className="font-medium text-sage-deep underline">Buat sesi pertama</Link>.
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
                busy={busy}
                onJoin={(x) => toggleMeetup(x, true)}
                onLeave={(x) => toggleMeetup(x, false)}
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
