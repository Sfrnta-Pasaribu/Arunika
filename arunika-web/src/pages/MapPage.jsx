import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ProposeZoneForm from '../components/ProposeZoneForm.jsx'
import ZoneMap from '../components/ZoneMap.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../lib/api'
import { CATEGORY_LABEL, noiseColor, toNumber } from '../lib/format'

const DEFAULT_CENTER = [-6.1995, 106.833] // Jakarta Pusat; sesuaikan dengan kota demo

const NOISE_OPTIONS = [
  { value: '', label: 'Semua tingkat kebisingan' },
  { value: '2', label: 'Sangat sepi (≤ 2)' },
  { value: '3', label: 'Cukup tenang (≤ 3)' },
]
const CROWD_OPTIONS = [
  { value: '', label: 'Semua tingkat keramaian' },
  { value: '2', label: 'Lengang (≤ 2)' },
  { value: '3', label: 'Tidak terlalu ramai (≤ 3)' },
]

export default function MapPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [filters, setFilters] = useState({ category: '', max_noise: '', max_crowd: '', q: '' })
  const [position, setPosition] = useState(null) // [lat, lng] pengguna
  const [center, setCenter] = useState(DEFAULT_CENTER)
  const [zones, setZones] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [geoMessage, setGeoMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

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

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div className="space-y-3.5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-2xl font-semibold sm:text-[1.75rem]">Peta zona tenang</h1>
        <p className="text-xs text-muted sm:text-sm">
          Pilih zona untuk melihat laporan kebisingan, keramaian, dan pencahayaan.
        </p>
      </header>

      <section aria-label="Filter zona" className="space-y-1.5">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
          <div className="col-span-2 min-w-0 sm:min-w-[11rem] sm:flex-1">
            <label htmlFor="q" className="text-xs font-medium text-muted">Cari nama tempat</label>
            <input
              id="q"
              type="search"
              value={filters.q}
              onChange={set('q')}
              placeholder="Taman, perpustakaan…"
              className="mt-0.5 w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-sm transition-colors focus:border-sage-deep focus:outline-none sm:py-2"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="category" className="text-xs font-medium text-muted">Jenis</label>
            <select
              id="category"
              value={filters.category}
              onChange={set('category')}
              className="mt-0.5 block w-full min-w-0 rounded-xl border border-line bg-paper px-2.5 py-1.5 text-sm transition-colors focus:border-sage-deep focus:outline-none sm:w-auto sm:px-3 sm:py-2"
            >
              <option value="">Semua jenis</option>
              {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="max_noise" className="text-xs font-medium text-muted">Kebisingan</label>
            <select
              id="max_noise"
              value={filters.max_noise}
              onChange={set('max_noise')}
              className="mt-0.5 block w-full min-w-0 rounded-xl border border-line bg-paper px-2.5 py-1.5 text-sm transition-colors focus:border-sage-deep focus:outline-none sm:w-auto sm:px-3 sm:py-2"
            >
              {NOISE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <label htmlFor="max_crowd" className="text-xs font-medium text-muted">Keramaian</label>
            <select
              id="max_crowd"
              value={filters.max_crowd}
              onChange={set('max_crowd')}
              className="mt-0.5 block w-full min-w-0 rounded-xl border border-line bg-paper px-2.5 py-1.5 text-sm transition-colors focus:border-sage-deep focus:outline-none sm:w-auto sm:px-3 sm:py-2"
            >
              {CROWD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={position ? () => setPosition(null) : locateMe}
            className="w-full cursor-pointer rounded-full bg-sun px-3 py-1.5 text-center text-[13px] font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98] sm:w-auto sm:px-4 sm:py-2 sm:text-sm"
          >
            {position ? 'Tampilkan semua zona' : 'Zona di sekitarku'}
          </button>
          <button
            type="button"
            onClick={proposing ? stopProposing : startProposing}
            className="w-full cursor-pointer rounded-full border border-line bg-paper px-3 py-1.5 text-center text-[13px] font-medium text-ink shadow-xs transition-all duration-200 hover:border-sage/50 hover:bg-line/50 active:scale-[0.98] sm:w-auto sm:px-4 sm:py-2 sm:text-sm"
          >
            {proposing ? 'Batal usul zona' : 'Usulkan zona baru'}
          </button>
        </div>

        <p className="text-xs text-muted">
          Lokasimu hanya dipakai untuk mencari zona terdekat dan tidak disimpan.
        </p>
      </section>

      {geoMessage && <p role="status" className="text-sm text-muted">{geoMessage}</p>}
      {notice && <p role="status" className="rounded-xl bg-sage/15 px-3 py-2 text-sm text-sage-deep">{notice}</p>}
      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      {proposing && (
        <ProposeZoneForm
          pick={pick}
          onCancel={stopProposing}
          onCreated={(zone) => {
            stopProposing()
            setNotice(`Terima kasih! “${zone.name}” sudah ditambahkan. Bantu yang lain dengan mengirim laporan kenyamanannya.`)
            setReloadKey((k) => k + 1)
            if (zone.latitude && zone.longitude) setCenter([zone.latitude, zone.longitude])
          }}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="h-[55vh] min-h-[360px] overflow-hidden rounded-2xl border border-line lg:h-[65vh]">
          <ZoneMap
            zones={zones}
            center={center}
            selectedId={selectedId}
            onSelect={setSelectedId}
            userPosition={position}
            pickMode={proposing}
            pick={pick}
            onPick={setPick}
          />
        </div>

        <aside aria-label="Daftar zona" className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center gap-3 px-1 text-xs text-muted">
            <Legend color="#2F5D50" label="Tenang" />
            <Legend color="#F4A259" label="Sedang" />
            <Legend color="#C8664A" label="Bising" />
            <Legend color="#9a97a3" label="Belum ada data" />
          </div>

          {loading && <p className="p-2 text-sm text-muted">Memuat zona…</p>}
          {!loading && zones.length === 0 && !error && (
            <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">
              Belum ada zona yang cocok. Coba longgarkan filter.
            </p>
          )}

          {zones.map((zone) => (
            <Link
              key={zone.id}
              to={`/zones/${zone.id}`}
              onMouseEnter={() => setSelectedId(zone.id)}
              className={`block rounded-2xl border bg-paper p-3 transition-colors hover:border-sage ${
                zone.id === selectedId ? 'border-sage-deep' : 'border-line'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: noiseColor(toNumber(zone.avg_noise)) }} aria-hidden="true" />
                <span className="font-medium">{zone.name}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {CATEGORY_LABEL[zone.category] || zone.category}
                {zone.distance_km !== undefined && ` · ${Number(zone.distance_km).toFixed(1)} km`}
                {` · ${zone.reports_count} laporan`}
              </p>
            </Link>
          ))}
        </aside>
      </div>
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
