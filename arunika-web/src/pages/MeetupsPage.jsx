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

  function toggleFormFromCard() {
    setShowForm((v) => {
      const next = !v
      if (next) window.scrollTo({ top: 0, behavior: 'smooth' })
      return next
    })
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line/80 bg-paper/75 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3 sm:gap-5">
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-semibold sm:text-[1.75rem]">Pertemuan santai</h1>
            <p className="mt-1 max-w-xl text-sm leading-snug text-muted">
              Sesi kecil di zona tenang. Datang seadanya, tanpa tekanan untuk banyak bicara.
            </p>
            <div className="mt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => setShowForm((v) => !v)}
                  className="cursor-pointer rounded-full bg-sun px-4 py-2 text-sm font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98]"
                >
                  {showForm ? 'Tutup form' : 'Buat sesi'}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-full bg-sun/85 px-4 py-2 text-sm font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun"
                >
                  Masuk untuk membuat sesi
                </Link>
              )}
            </div>
          </div>
          <MorningWalkIllustration />
        </div>
      </section>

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
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
              energy === value
                ? 'bg-sage-deep text-white shadow-xs'
                : 'border border-line bg-paper text-ink hover:border-sage/50 hover:bg-line/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {(error || actions.error) && <p role="alert" className="text-sm text-clay">{error || actions.error}</p>}
      {loading && <p className="text-sm text-muted">Memuat sesi…</p>}
      {!loading && meetups.length === 0 && !error && (
        <p className="rounded-2xl border border-dashed border-line bg-paper/50 p-4 text-sm text-muted">Belum ada sesi mendatang.</p>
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

        {!loading && (
          <CreateSessionInviteCard
            loggedIn={Boolean(user)}
            isOpen={showForm}
            onToggle={toggleFormFromCard}
          />
        )}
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
        <div className="min-w-0">
          <label htmlFor="energy" className="text-sm font-medium">Tingkat energi</label>
          <select id="energy" value={form.energy_level} onChange={set('energy_level')} className={input}>
            {Object.entries(ENERGY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="min-w-0">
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
        <button type="submit" disabled={busy} className="cursor-pointer rounded-full bg-sage-deep px-5 py-2 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60">
          {busy ? 'Menyimpan…' : 'Buat sesi'}
        </button>
      </div>
    </form>
  )
}

function CreateSessionInviteCard({ loggedIn, isOpen, onToggle }) {
  const cardClass =
    'group flex h-full min-h-[12rem] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-paper/50 p-6 text-center transition-all duration-200 hover:border-sage hover:bg-paper'

  const content = (
    <>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sun/25 text-sun-deep transition-transform duration-200 group-hover:scale-105">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
          <path d="M10 4v12M4 10h12" strokeLinecap="round" />
        </svg>
      </span>
      <h3 className="mt-3 text-base font-semibold text-ink">
        {loggedIn ? (isOpen ? 'Tutup form buat sesi' : 'Buat sesi baru') : 'Buat sesi baru'}
      </h3>
      <p className="mt-1 max-w-[15rem] text-xs leading-relaxed text-muted">
        {loggedIn
          ? 'Punya ide kegiatan tenang seperti baca hening atau jalan pagi? Ajak teman bergabung.'
          : 'Masuk terlebih dahulu untuk mengajak orang lain berkumpul di zona tenang.'}
      </p>
      <span className="mt-3 inline-flex items-center rounded-full bg-sun/85 px-3.5 py-1 text-xs font-medium text-ink transition-colors group-hover:bg-sun">
        {loggedIn ? (isOpen ? 'Tutup form' : 'Buat sesi') : 'Masuk untuk membuat sesi'}
      </span>
    </>
  )

  if (!loggedIn) {
    return (
      <Link to="/login" className={cardClass}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onToggle} className={`${cardClass} cursor-pointer`}>
      {content}
    </button>
  )
}

function MorningWalkIllustration() {
  return (
    <svg
      viewBox="0 0 180 112"
      aria-hidden="true"
      className="h-20 w-28 shrink-0 sm:-my-2 sm:h-32 sm:w-48"
    >
      {/* Pendar matahari fajar */}
      <circle cx="122" cy="58" r="32" className="fill-sun/25" />
      <circle cx="122" cy="58" r="22" className="fill-sun/45" />
      <path d="M104 60 A18 18 0 0 1 140 60 Z" className="fill-sun" />
      <g strokeWidth="2.2" strokeLinecap="round" className="stroke-sun">
        <line x1="122" y1="34" x2="122" y2="27" />
        <line x1="104" y1="42" x2="99" y2="37" />
        <line x1="140" y1="42" x2="145" y2="37" />
      </g>

      {/* Awan lembut */}
      <rect x="24" y="28" width="32" height="6" rx="3" className="fill-paper" />
      <rect x="38" y="37" width="22" height="5" rx="2.5" className="fill-cream" />

      {/* Bukit & jalan setapak pagi */}
      <path d="M8 74 Q54 48 100 66 T172 68 L172 102 L8 102 Z" className="fill-sage/45" />
      <path d="M8 84 Q66 64 120 78 T172 80 L172 102 L8 102 Z" className="fill-sage-deep/35" />
      <path d="M18 102 Q76 88 158 92" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-cream/85" />

      {/* Orang berjalan santai menikmati pagi */}
      <g transform="translate(64, 42)">
        {/* Bayangan lembut di jalan */}
        <ellipse cx="14" cy="49" rx="11" ry="2.5" className="fill-sage-deep/30" />
        {/* Kepala */}
        <circle cx="15" cy="8" r="5" className="fill-ink/85" />
        {/* Badan / baju hangat clay */}
        <path d="M10 15 C10 14 20 14 20 16 L21 31 L9 31 Z" className="fill-clay/85" />
        {/* Lengan santai */}
        <path d="M11 17 L5 26" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-ink/80" />
        <path d="M19 17 L25 25" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-ink/80" />
        {/* Kaki melangkah santai */}
        <path d="M12 31 L7 47" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-sage-deep" />
        <path d="M17 31 L23 46" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-sage-deep" />
      </g>
    </svg>
  )
}
