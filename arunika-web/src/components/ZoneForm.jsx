import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { CATEGORY_LABEL } from '../lib/format'
import { parseMapsLink } from '../lib/mapsLink'

const DEFAULT_CENTER = [-6.1995, 106.833]
const field = 'mt-1 w-full rounded-lg border border-line bg-cream px-3 py-2 text-sm'

export const EMPTY_ZONE = { name: '', category: 'park', address: '', description: '', latitude: '', longitude: '' }

const toNum = (v) => {
  const text = String(v ?? '').trim().replace(',', '.')
  if (text === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}
const isPoint = (lat, lng) => lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180

function KeepInView({ point }) {
  const map = useMap()
  const lat = point?.[0]
  const lng = point?.[1]
  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng], 16)
  }, [lat, lng, map])
  return null
}

function ClickToSet({ onChoose }) {
  useMapEvents({ click: (e) => onChoose([e.latlng.lat, e.latlng.lng]) })
  return null
}

/** Peta kecil untuk memastikan titik tidak keliru. Klik peta untuk memindahkan titik. */
function PointPreview({ point, onChoose }) {
  return (
    <div>
      <MapContainer
        center={point ?? DEFAULT_CENTER}
        zoom={point ? 16 : 12}
        scrollWheelZoom={false}
        className="h-56 w-full rounded-xl border border-line"
        style={{ cursor: 'crosshair' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <KeepInView point={point} />
        <ClickToSet onChoose={onChoose} />
        {point && (
          <CircleMarker
            center={point}
            radius={11}
            pathOptions={{ color: '#b9691f', weight: 3, fillColor: '#e9a35b', fillOpacity: 0.75 }}
          />
        )}
      </MapContainer>
      <p className="mt-1 text-xs text-muted">
        {point ? 'Titik oranye adalah lokasi tempat ini. Klik peta untuk memindahkannya.' : 'Klik peta untuk menandai lokasi, atau isi koordinat di atas.'}
      </p>
    </div>
  )
}

/**
 * Form tambah / ubah / usul tempat. Dipakai di dashboard admin dan di halaman peta (pengguna).
 * Lokasi bisa diisi dari tautan Google Maps, koordinat manual, atau klik di peta.
 * - pick / onPointChange: sinkron dengan peta besar di halaman peta (opsional)
 * - showMiniMap: tampilkan peta kecil untuk memeriksa titik
 */
export default function ZoneForm({
  initial = EMPTY_ZONE,
  onSave,
  onCancel,
  busy = false,
  error = '',
  submitLabel = 'Simpan',
  note = '',
  compact = false,
  showMiniMap = false,
  pick = null,
  onPointChange,
  className = 'space-y-3 rounded-2xl border border-sun bg-paper p-4',
}) {
  const [form, setForm] = useState(initial)
  const [link, setLink] = useState('')
  const [linkMsg, setLinkMsg] = useState({ type: '', text: '' })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const lat = toNum(form.latitude)
  const lng = toNum(form.longitude)
  const point = isPoint(lat, lng) ? [lat, lng] : null

  // klik di peta besar (halaman peta) mengisi koordinat
  useEffect(() => {
    if (!pick) return
    if (point && Math.abs(point[0] - pick[0]) < 1e-7 && Math.abs(point[1] - pick[1]) < 1e-7) return
    setForm((f) => ({ ...f, latitude: pick[0].toFixed(7), longitude: pick[1].toFixed(7) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick])

  const choosePoint = (p) => {
    setForm((f) => ({ ...f, latitude: p[0].toFixed(7), longitude: p[1].toFixed(7) }))
    onPointChange?.(p)
  }

  const fillFromLink = () => {
    const r = parseMapsLink(link)
    if (r.error) {
      setLinkMsg({ type: 'error', text: r.error })
      return
    }
    setForm((f) => ({ ...f, name: r.name, category: r.category, latitude: String(r.latitude), longitude: String(r.longitude) }))
    onPointChange?.([r.latitude, r.longitude])
    setLinkMsg({ type: 'ok', text: `Terisi: ${r.name}. Periksa lagi jenis dan nama tempatnya.` })
  }

  const submit = (e) => {
    e.preventDefault()
    onSave({
      name: form.name.trim(),
      category: form.category,
      address: form.address.trim() || null,
      description: form.description.trim() || null,
      latitude: lat,
      longitude: lng,
    })
  }

  const grid = compact ? 'grid gap-3' : 'grid gap-3 sm:grid-cols-2'

  return (
    <form onSubmit={submit} className={className}>
      <div className="rounded-xl bg-cream p-3">
        <label htmlFor="zf-link" className="block text-sm font-medium">Isi otomatis dari tautan Google Maps (opsional)</label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input
            id="zf-link"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://www.google.com/maps/place/..."
            className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 py-2 text-sm"
          />
          <button type="button" onClick={fillFromLink} className="rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-line/60">
            Isi otomatis
          </button>
        </div>
        {linkMsg.text && (
          <p role="status" className={`mt-1 text-xs ${linkMsg.type === 'error' ? 'text-clay' : 'text-sage-deep'}`}>{linkMsg.text}</p>
        )}
      </div>

      <div className={grid}>
        <div>
          <label htmlFor="zf-name" className="text-sm font-medium">Nama tempat</label>
          <input id="zf-name" required maxLength={120} value={form.name} onChange={set('name')} className={field} />
        </div>
        <div>
          <label htmlFor="zf-cat" className="text-sm font-medium">Jenis</label>
          <select id="zf-cat" value={form.category} onChange={set('category')} className={field}>
            {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="zf-lat" className="text-sm font-medium">Latitude</label>
          <input
            id="zf-lat"
            required
            inputMode="decimal"
            value={form.latitude}
            onChange={set('latitude')}
            onBlur={() => point && onPointChange?.(point)}
            placeholder="-6.1995"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="zf-lng" className="text-sm font-medium">Longitude</label>
          <input
            id="zf-lng"
            required
            inputMode="decimal"
            value={form.longitude}
            onChange={set('longitude')}
            onBlur={() => point && onPointChange?.(point)}
            placeholder="106.8330"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="zf-addr" className="text-sm font-medium">Alamat (opsional)</label>
          <input id="zf-addr" maxLength={255} value={form.address} onChange={set('address')} className={field} />
        </div>
        <div>
          <label htmlFor="zf-desc" className="text-sm font-medium">Deskripsi (opsional)</label>
          <input id="zf-desc" maxLength={1000} value={form.description} onChange={set('description')} placeholder="Mengapa tempat ini tenang?" className={field} />
        </div>
      </div>

      {showMiniMap && <PointPreview point={point} onChoose={choosePoint} />}

      {!point && (lat !== null || lng !== null) && (
        <p role="alert" className="text-xs text-clay">Koordinat belum valid. Latitude antara -90 dan 90, longitude antara -180 dan 180.</p>
      )}

      {note && <p className="text-xs text-muted">{note}</p>}
      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy || !point}
          className="rounded-full bg-sage-deep px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Menyimpan…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-line px-5 py-2 text-sm font-medium hover:bg-line/60">
            Batal
          </button>
        )}
      </div>
    </form>
  )
}
