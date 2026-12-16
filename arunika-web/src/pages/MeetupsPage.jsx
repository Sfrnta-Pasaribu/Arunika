import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import MeetupCard from '../components/MeetupCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useMeetupActions from '../hooks/useMeetupActions.js'
import { api } from '../lib/api'
import { ENERGY_LABEL } from '../lib/format'

const ACTIVITY_SUGGESTIONS = ['baca hening', 'jalan pagi', 'menggambar', 'menulis jurnal', 'minum teh']

export default function MeetupsPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const zoneParam = params.get('zone') || ''

  const [energy, setEnergy] = useState('')
  const [meetups, setMeetups] = useState([])
  const [joinedIds, setJoinedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const page = await api('/meetups', { params: { energy_level: energy } })
      setMeetups(page.data)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [energy])

  const loadJoined = useCallback(async () => {
    if (!user) {
      setJoinedIds(new Set())
      return
    }
    try {
      const page = await api('/me/meetups')
      setJoinedIds(new Set(page.data.map((m) => m.id)))
    } catch {
      /* tidak kritis */
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadJoined()
  }, [loadJoined])

  // datang dari tombol "Buat sesi di zona ini": buka form dengan zona terpilih
  useEffect(() => {
    if (zoneParam && user) setShowForm(true)
  }, [zoneParam, user])

  const actions = useMeetupActions(async () => {
    await Promise.all([load(), loadJoined()])
  })

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Pertemuan santai</h1>
          <p className="mt-1 max-w-xl text-muted">
            Sesi kecil di zona tenang. Datang seadanya, tanpa tekanan untuk banyak bicara.
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-full bg-sun px-4 py-2 text-sm font-medium text-ink hover:bg-sun/80"
          >
            {showForm ? 'Tutup form' : 'Buat sesi'}
          </button>
        ) : (
          <Link to="/login" className="text-sm font-medium text-sage-deep underline">Masuk untuk membuat sesi</Link>
        )}
      </header>

      {showForm && (
        <MeetupForm
          initialZoneId={zoneParam}
          onCreated={() => {
            setShowForm(false)
            load()
            loadJoined()
          }}
        />
      )}

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter tingkat energi">
        {[['', 'Semua'], ...Object.entries(ENERGY_LABEL)].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={energy === value}
            onClick={() => setEnergy(value)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              energy === value ? 'bg-sage-deep text-white' : 'border border-line bg-paper hover:bg-line/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {(error || actions.error) && <p role="alert" className="text-sm text-clay">{error || actions.error}</p>}
      {loading && <p className="text-sm text-muted">Memuat sesi…</p>}
      {!loading && meetups.length === 0 && !error && (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Belum ada sesi mendatang.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {meetups.map((m) => (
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
    </div>
  )
}

function MeetupForm({ initialZoneId, onCreated }) {
  const [zones, setZones] = useState([])
  const [form, setForm] = useState({
    quiet_zone_id: initialZoneId || '',
    title: '',
    description: '',
    activity_type: 'baca hening',
    energy_level: 'low',
    starts_at: '',
    capacity: 6,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/quiet-zones').then(setZones).catch(() => {})
  }, [])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/meetups', {
        method: 'POST',
        body: {
          ...form,
          quiet_zone_id: Number(form.quiet_zone_id),
          capacity: Number(form.capacity),
          description: form.description || null,
          starts_at: new Date(form.starts_at).toISOString(),
        },
      })
      onCreated?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm'

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-paper p-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <label htmlFor="title" className="text-sm font-medium">Judul sesi</label>
        <input id="title" required maxLength={120} value={form.title} onChange={set('title')} placeholder="Contoh: Baca bareng dalam hening" className={input} />
      </div>

      <div>
        <label htmlFor="zone" className="text-sm font-medium">Lokasi (zona tenang)</label>
        <select id="zone" required value={form.quiet_zone_id} onChange={set('quiet_zone_id')} className={input}>
          <option value="">Pilih zona…</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="starts_at" className="text-sm font-medium">Waktu mulai</label>
        <input id="starts_at" type="datetime-local" required value={form.starts_at} onChange={set('starts_at')} className={input} />
      </div>

      <div>
        <label htmlFor="activity" className="text-sm font-medium">Jenis kegiatan</label>
        <input id="activity" required maxLength={40} list="activity-list" value={form.activity_type} onChange={set('activity_type')} className={input} />
        <datalist id="activity-list">
          {ACTIVITY_SUGGESTIONS.map((a) => <option key={a} value={a} />)}
        </datalist>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="energy" className="text-sm font-medium">Tingkat energi</label>
          <select id="energy" value={form.energy_level} onChange={set('energy_level')} className={input}>
            {Object.entries(ENERGY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="capacity" className="text-sm font-medium">Kuota (2-12)</label>
          <input id="capacity" type="number" min="2" max="12" required value={form.capacity} onChange={set('capacity')} className={input} />
        </div>
      </div>

      <div className="md:col-span-2">
        <label htmlFor="desc" className="text-sm font-medium">Deskripsi (opsional)</label>
        <textarea id="desc" rows={2} maxLength={1000} value={form.description} onChange={set('description')} className={input} />
      </div>

      {error && <p role="alert" className="text-sm text-clay md:col-span-2">{error}</p>}

      <div className="md:col-span-2">
        <button type="submit" disabled={busy} className="rounded-full bg-sage-deep px-5 py-2 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60">
          {busy ? 'Menyimpan…' : 'Buat sesi'}
        </button>
      </div>
    </form>
  )
}
