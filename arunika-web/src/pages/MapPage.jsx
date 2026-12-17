import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ComfortBars from '../components/ComfortBars.jsx'
import ProposeZoneForm from '../components/ProposeZoneForm.jsx'
import ZoneMap from '../components/ZoneMap.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import useMeetupActions from '../hooks/useMeetupActions.js'
import { api } from '../lib/api'
import { CATEGORY_LABEL, formatDateTime, noiseColor, toNumber } from '../lib/format'

const DEFAULT_CENTER = [-6.1995, 106.833] // Jakarta Pusat; sesuaikan dengan kota demo

const NOISE_OPTIONS = [
  { value: '', label: 'Semua kebisingan' },
  { value: '2', label: 'Sangat sepi (≤ 2)' },
  { value: '3', label: 'Cukup tenang (≤ 3)' },
]
const CROWD_OPTIONS = [
  { value: '', label: 'Semua keramaian' },
  { value: '2', label: 'Lengang (≤ 2)' },
  { value: '3', label: 'Tidak terlalu ramai (≤ 3)' },
]

export default function MapPage() {
  const { user } = useAuth()
  const isAdmin = Boolean(user?.is_admin)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const focusId = Number(searchParams.get('zone')) || null
  const focusedRef = useRef(null)

  const [filters, setFilters] = useState({ category: '', max_noise: '', max_crowd: '', q: '' })
  const [position, setPosition] = useState(null) // [lat, lng] pengguna
  const [center, setCenter] = useState(DEFAULT_CENTER)
  const [zones, setZones] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [geoMessage, setGeoMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [joinedIds, setJoinedIds] = useState(new Set())
  const [checkingIn, setCheckingIn] = useState(false)
  const [checkInError, setCheckInError] = useState('')
  const [checkInConflict, setCheckInConflict] = useState(false)

  const [proposing, setProposing] = useState(false)
  const [pick, setPick] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const params = { ...filters }
    if (position) {
      params.lat = position[0]
      params.lng = position[1]
      params.radius_km = 5
    }
    // jeda singkat agar tidak meminta data di setiap ketikan pencarian
    const timer = setTimeout(() => {
      api('/quiet-zones', { params })
        .then((data) => {
          if (cancelled) return
          setZones(data)
          setError('')
        })
        .catch((err) => !cancelled && setError(err.message))
        .finally(() => !cancelled && setLoading(false))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [filters, position, reloadKey])

  // tautan /peta?zone=ID (mis. dari dashboard admin) menyorot satu tempat
  useEffect(() => {
    if (!focusId || focusedRef.current === focusId) return
    const target = zones.find((z) => z.id === focusId)
    if (!target) return
    focusedRef.current = focusId
    setSelectedId(target.id)
    setCenter([Number(target.latitude), Number(target.longitude)])
  }, [focusId, zones])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      setDetailError('')
      return
    }
    setDetailLoading(true)
    setDetailError('')
    try {
      const data = await api(`/quiet-zones/${id}`)
      setDetail(data)
    } catch (err) {
      setDetailError(err.message)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const loadJoined = useCallback(async () => {
    if (!user || user.is_admin) {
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
    setCheckInError('')
    setCheckInConflict(false)
    if (!selectedId) {
      setDetail(null)
      setDetailError('')
      return
    }
    loadDetail(selectedId)
  }, [selectedId, loadDetail])

  useEffect(() => {
    loadJoined()
  }, [loadJoined])

  const actions = useMeetupActions(async () => {
    await Promise.all([loadDetail(selectedId), loadJoined()])
  })

  function locateMe() {
    if (!navigator.geolocation) {
      setGeoMessage('Peramban ini tidak mendukung lokasi.')
      return
    }
    setGeoMessage('Mencari lokasimu…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = [pos.coords.latitude, pos.coords.longitude]
        setPosition(p)
        setCenter(p)
        setGeoMessage('')
      },
      () => setGeoMessage('Lokasi tidak bisa diakses. Kamu tetap bisa menjelajah peta secara manual.'),
      { enableHighAccuracy: false, timeout: 10000 },
    )
  }

  function startProposing() {
    if (!user) {
      navigate('/login', { state: { from: '/peta' } })
      return
    }
    setNotice('')
    setPick(null)
    setProposing(true)
  }

  function stopProposing() {
    setProposing(false)
    setPick(null)
  }

  function handleSelectZone(id) {
    setSelectedId(id)
    const target = zones.find((z) => z.id === id)
    if (target?.latitude && target?.longitude) {
      setCenter([Number(target.latitude), Number(target.longitude)])
    }
  }

  async function handleZoneCheckIn(zoneId) {
    setCheckingIn(true)
    setCheckInError('')
    setCheckInConflict(false)
    try {
      await api('/check-ins', { method: 'POST', body: { quiet_zone_id: zoneId } })
      navigate('/session')
    } catch (err) {
      setCheckInError(err.message || 'Gagal melakukan check-in.')
      setCheckInConflict(err.status === 409)
    } finally {
      setCheckingIn(false)
    }
  }

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }))
  const hasFilter = Boolean(filters.q || filters.category || filters.max_noise || filters.max_crowd)
  const filterPillClass = (active) =>
    `w-full min-w-0 truncate rounded-full border px-2.5 py-1.5 text-xs font-medium shadow-sm backdrop-blur-md transition-colors focus:border-sage-deep focus:outline-none sm:w-auto ${
      active
        ? 'border-sage-deep bg-sage-deep text-white'
        : 'border-white/85 bg-white/90 text-ink hover:bg-white'
    }`

  return (
    <div className="space-y-3">
      {/* Baris judul dan tombol utama */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-semibold sm:text-[1.75rem]">Peta zona tenang</h1>
          <p className="text-xs text-muted">
            Lokasimu hanya dipakai untuk mencari zona terdekat dan tidak disimpan.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={position ? () => setPosition(null) : locateMe}
            className="flex-1 cursor-pointer rounded-full bg-sun px-3.5 py-1.5 text-center text-xs font-semibold whitespace-nowrap text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98] sm:flex-none sm:px-4 sm:py-2 sm:text-sm"
          >
            {position ? 'Tampilkan semua zona' : 'Zona di sekitarku'}
          </button>
          {isAdmin ? (
            <Link
              to="/admin"
              className="flex-1 cursor-pointer rounded-full border border-line bg-paper px-3.5 py-1.5 text-center text-xs font-medium whitespace-nowrap text-ink shadow-xs transition-all duration-200 hover:border-sage/50 hover:bg-line/50 active:scale-[0.98] sm:flex-none sm:px-4 sm:py-2 sm:text-sm"
            >
              Kelola tempat di dashboard
            </Link>
          ) : (
            <button
              type="button"
              onClick={proposing ? stopProposing : startProposing}
              className="flex-1 cursor-pointer rounded-full border border-line bg-paper px-3.5 py-1.5 text-center text-xs font-medium whitespace-nowrap text-ink shadow-xs transition-all duration-200 hover:border-sage/50 hover:bg-line/50 active:scale-[0.98] sm:flex-none sm:px-4 sm:py-2 sm:text-sm"
            >
              {proposing ? 'Batal usul zona' : 'Usulkan zona baru'}
            </button>
          )}
        </div>
      </header>

      {geoMessage && <p role="status" className="text-sm text-muted">{geoMessage}</p>}
      {notice && <p role="status" className="rounded-xl bg-sage/15 px-3 py-2 text-sm text-sage-deep">{notice}</p>}
      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      {/* Layar lebar: panel kiri 320px, peta sisanya. Layar HP: peta di atas, panel di bawah */}
      <div className="flex flex-col gap-3.5 lg:grid lg:h-[calc(100vh-12.5rem)] lg:min-h-[520px] lg:grid-cols-[20rem_1fr]">
        {/* Peta + kotak cari & filter melayang */}
        <section
          aria-label="Peta interaktif dan filter zona"
          className="relative order-1 h-[50vh] min-h-[340px] overflow-hidden rounded-2xl border border-line bg-mist/40 shadow-[0_6px_24px_-10px_rgba(36,48,44,0.12)] lg:order-2 lg:h-full"
        >
          <ZoneMap
            zones={zones}
            center={center}
            selectedId={selectedId}
            onSelect={handleSelectZone}
            userPosition={position}
            pickMode={proposing}
            pick={pick}
            onPick={setPick}
          />

          {/* Kotak cari & filter berbentuk tombol kecil melayang di atas peta */}
          <div
            aria-label="Filter zona"
            className="pointer-events-none absolute top-2.5 right-2.5 left-12 z-[1001] sm:top-3 sm:right-3 sm:left-14"
          >
            <div className="pointer-events-auto grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
              <div className="relative col-span-2 min-w-0 sm:w-48">
                <label htmlFor="q" className="sr-only">Cari nama tempat</label>
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" aria-hidden="true">
                  <SearchIcon />
                </span>
                <input
                  id="q"
                  type="search"
                  value={filters.q}
                  onChange={set('q')}
                  placeholder="Cari tempat…"
                  className="w-full rounded-full border border-white/85 bg-white/90 py-1.5 pr-3 pl-8 text-xs text-ink shadow-sm backdrop-blur-md placeholder:text-muted focus:border-sage-deep focus:outline-none"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="category" className="sr-only">Jenis</label>
                <select
                  id="category"
                  value={filters.category}
                  onChange={set('category')}
                  className={filterPillClass(Boolean(filters.category))}
                >
                  <option value="">Semua jenis</option>
                  {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label htmlFor="max_noise" className="sr-only">Kebisingan</label>
                <select
                  id="max_noise"
                  value={filters.max_noise}
                  onChange={set('max_noise')}
                  className={filterPillClass(Boolean(filters.max_noise))}
                >
                  {NOISE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div className="col-span-2 min-w-0 sm:col-span-1">
                <label htmlFor="max_crowd" className="sr-only">Keramaian</label>
                <select
                  id="max_crowd"
                  value={filters.max_crowd}
                  onChange={set('max_crowd')}
                  className={filterPillClass(Boolean(filters.max_crowd))}
                >
                  {CROWD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              {hasFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ category: '', max_noise: '', max_crowd: '', q: '' })}
                  className="col-span-2 w-fit cursor-pointer rounded-full border border-white/85 bg-white/90 px-2.5 py-1 text-xs font-medium text-clay shadow-sm backdrop-blur-md hover:bg-white sm:col-span-1"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Panel kiri (320px di layar lebar, di bawah peta pada HP) */}
        <aside
          aria-label="Panel zona"
          className="order-2 min-w-0 space-y-3 rounded-2xl border border-line bg-paper p-3.5 shadow-[0_2px_12px_-6px_rgba(36,48,44,0.08)] lg:order-1 lg:h-full lg:overflow-y-auto"
        >
          {proposing ? (
            <ProposeZoneForm
              pick={pick}
              onPointChange={(p) => {
                setPick(p)
                setCenter(p)
              }}
              onCancel={stopProposing}
              onCreated={(zone) => {
                stopProposing()
                setNotice(
                  zone.status === 'pending'
                    ? `Terima kasih! “${zone.name}” sudah dikirim dan akan tampil di peta setelah disetujui admin. Pantau statusnya di halaman Profil.`
                    : `“${zone.name}” sudah ditambahkan ke peta.`,
                )
                setReloadKey((k) => k + 1)
                if (zone.latitude && zone.longitude) setCenter([zone.latitude, zone.longitude])
              }}
            />
          ) : selectedId ? (
            <SelectedZonePanel
              zoneSummary={zones.find((z) => z.id === selectedId) || null}
              detail={detail}
              loading={detailLoading}
              error={detailError}
              user={user}
              isAdmin={isAdmin}
              joinedIds={joinedIds}
              checkingIn={checkingIn}
              checkInError={checkInError}
              checkInConflict={checkInConflict}
              meetupActions={actions}
              onBack={() => setSelectedId(null)}
              onCheckIn={handleZoneCheckIn}
            />
          ) : (
            <ZoneListPanel
              zones={zones}
              loading={loading}
              error={error}
              onSelect={handleSelectZone}
            />
          )}
        </aside>
      </div>
    </div>
  )
}

function ZoneListPanel({ zones, loading, error, onSelect }) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2">
        <h2 className="text-base font-semibold text-ink">Daftar zona</h2>
        {!loading && <span className="text-xs text-muted">{zones.length} tempat</span>}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <Legend color="#2F5D50" label="Tenang" />
        <Legend color="#F4A259" label="Sedang" />
        <Legend color="#C8664A" label="Bising" />
        <Legend color="#9a97a3" label="Belum ada data" />
      </div>

      {loading && <p className="py-4 text-sm text-muted">Memuat zona…</p>}
      {!loading && zones.length === 0 && !error && (
        <p className="rounded-xl border border-dashed border-line bg-cream/50 p-4 text-sm text-muted">
          Belum ada zona yang cocok. Coba longgarkan filter.
        </p>
      )}

      <div className="space-y-2">
        {zones.map((zone) => (
          <button
            key={zone.id}
            type="button"
            onClick={() => onSelect(zone.id)}
            className="block w-full cursor-pointer rounded-xl border border-line bg-cream/40 p-3 text-left transition-colors hover:border-sage hover:bg-cream/80"
          >
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: noiseColor(toNumber(zone.avg_noise)) }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{zone.name}</span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {CATEGORY_LABEL[zone.category] || zone.category}
              {zone.distance_km !== undefined && ` · ${Number(zone.distance_km).toFixed(1)} km`}
              {` · ${zone.reports_count} laporan`}
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}

function SelectedZonePanel({
  zoneSummary,
  detail,
  loading,
  error,
  user,
  isAdmin,
  joinedIds,
  checkingIn,
  checkInError,
  checkInConflict,
  meetupActions,
  onBack,
  onCheckIn,
}) {
  const zone = detail || zoneSummary
  const nearestMeetup = detail?.upcoming_meetups?.[0] || null
  const isHost = Boolean(user && nearestMeetup && user.id === nearestMeetup.host_id)
  const isJoined = Boolean(nearestMeetup && joinedIds.has(nearestMeetup.id))
  const meetupFull = Boolean(nearestMeetup && nearestMeetup.participants_count >= nearestMeetup.capacity)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer text-xs font-medium text-muted hover:text-ink hover:underline"
        >
          ← Semua zona
        </button>
        {zone && (
          <Link to={`/zones/${zone.id}`} className="text-xs font-medium text-sage-deep hover:underline">
            Halaman detail →
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-clay/30 bg-clay/10 px-3 py-2 text-xs text-clay">
          {error}
        </p>
      )}

      {!zone && loading && <p className="py-4 text-sm text-muted">Memuat detail zona…</p>}

      {zone && (
        <>
          <div>
            <span className="inline-block rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-medium text-sage-deep">
              {CATEGORY_LABEL[zone.category] || zone.category}
            </span>
            <h2 className="mt-1.5 text-xl leading-snug font-semibold text-ink break-words">{zone.name}</h2>
            {zone.address && <p className="mt-1 text-xs leading-relaxed text-muted break-words">{zone.address}</p>}
          </div>

          <div className="rounded-xl border border-line/80 bg-cream/55 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="font-sans text-xs font-semibold tracking-wide text-muted uppercase">Kenyamanan</h3>
              <span className="text-xs font-medium text-muted">{zone.reports_count} laporan</span>
            </div>
            <ComfortBars noise={zone.avg_noise} crowd={zone.avg_crowd} lighting={zone.avg_lighting} />
          </div>

          {isAdmin ? (
            <div className="rounded-xl border border-line/80 bg-cream/40 p-3 text-xs text-muted">
              <p>Kamu masuk sebagai admin. Untuk mengubah data tempat ini, buka dashboard.</p>
              <Link to="/admin" className="mt-1 inline-block font-semibold text-sage-deep hover:underline">
                Buka dashboard admin →
              </Link>
            </div>
          ) : (
            <>
              <div>
                {user ? (
                  <button
                    type="button"
                    disabled={checkingIn}
                    onClick={() => onCheckIn(zone.id)}
                    className="w-full cursor-pointer rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-white shadow-xs transition-all duration-200 hover:bg-sage-deep/90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {checkingIn ? 'Memproses check-in…' : 'Check-in di sini'}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: '/peta' }}
                    className="block w-full rounded-full bg-sun px-4 py-2 text-center text-sm font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun/85"
                  >
                    Masuk untuk check-in
                  </Link>
                )}

                {checkInError && (
                  <div role="alert" className="mt-2 rounded-xl border border-clay/30 bg-clay/10 px-3 py-2 text-xs text-clay">
                    <p>{checkInError}</p>
                    {checkInConflict && (
                      <Link to="/session" className="mt-1 inline-block font-semibold text-sage-deep underline">
                        Lihat check-in aktif di Jeda layar →
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-line/80 bg-cream/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-sans text-xs font-semibold tracking-wide text-muted uppercase">Sesi terdekat</h3>
                  <Link
                    to={user ? `/meetups?zone=${zone.id}` : '/login'}
                    className="text-xs font-medium text-sage-deep hover:underline"
                  >
                    + Buat sesi
                  </Link>
                </div>

                {loading && !detail ? (
                  <p className="mt-2 text-xs text-muted">Memuat sesi…</p>
                ) : nearestMeetup ? (
                  <div className="mt-2 space-y-2">
                    <p className="text-sm leading-snug font-semibold text-ink break-words">{nearestMeetup.title}</p>
                    <p className="text-xs text-muted">
                      {formatDateTime(nearestMeetup.starts_at)} · {nearestMeetup.participants_count}/{nearestMeetup.capacity} peserta
                    </p>

                    {meetupActions.error && (
                      <p role="alert" className="text-xs text-clay">{meetupActions.error}</p>
                    )}

                    {!user ? (
                      <Link
                        to="/login"
                        state={{ from: '/peta' }}
                        className="inline-block rounded-full bg-sun px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-sun/85"
                      >
                        Masuk untuk bergabung
                      </Link>
                    ) : isHost ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-sun/25 px-2.5 py-1 text-xs font-medium text-sun-deep">Kamu host</span>
                        <button
                          type="button"
                          disabled={meetupActions.busy}
                          onClick={() => meetupActions.checkIn(nearestMeetup)}
                          className="cursor-pointer rounded-full bg-sage-deep px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sage-deep/90 disabled:opacity-50"
                        >
                          Check-in sesi
                        </button>
                      </div>
                    ) : isJoined ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={meetupActions.busy}
                          onClick={() => meetupActions.checkIn(nearestMeetup)}
                          className="cursor-pointer rounded-full bg-sage-deep px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sage-deep/90 disabled:opacity-50"
                        >
                          Check-in sesi
                        </button>
                        <button
                          type="button"
                          disabled={meetupActions.busy}
                          onClick={() => meetupActions.leave(nearestMeetup)}
                          className="cursor-pointer rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:bg-line/50 disabled:opacity-50"
                        >
                          Keluar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={meetupActions.busy || meetupFull}
                        onClick={() => meetupActions.join(nearestMeetup)}
                        className="cursor-pointer rounded-full bg-sage-deep px-4 py-1.5 text-xs font-medium text-white hover:bg-sage-deep/90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {meetupFull ? 'Kuota penuh' : 'Gabung'}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted">Belum ada sesi terdekat di zona ini.</p>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

function Legend({ color, label }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5" aria-hidden="true">
      <circle cx="7" cy="7" r="4.8" />
      <path d="m10.8 10.8 3 3" strokeLinecap="round" />
    </svg>
  )
}
