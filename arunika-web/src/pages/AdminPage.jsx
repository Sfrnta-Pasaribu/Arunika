import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext.jsx'
import { CATEGORY_LABEL, formatDate } from '../lib/format'
import ZoneForm, { EMPTY_ZONE } from '../components/ZoneForm.jsx'

const TABS = [
  { key: 'pending', label: 'Menunggu' },
  { key: 'approved', label: 'Tempat aktif' },
  { key: 'rejected', label: 'Ditolak / disembunyikan' },
]

const field = 'mt-1 w-full rounded-lg border border-line bg-cream px-3 py-2 text-sm'

export default function AdminPage() {
  const { user } = useAuth()
  const [status, setStatus] = useState('pending')
  const [query, setQuery] = useState('')
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [zones, setZones] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [rejectingId, setRejectingId] = useState(null)
  const [reason, setReason] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState(null) // { text, zoneId }

  const load = useCallback(() => {
    setError('')
    return api('/admin/zones', { params: { status, q: query.trim() || undefined } })
      .then((res) => {
        setCounts(res.counts)
        setZones(res.data)
      })
      .catch((err) => setError(err.message))
  }, [status, query])

  useEffect(() => {
    setRejectingId(null)
    setEditingId(null)
    const timer = setTimeout(load, query ? 300 : 0)
    return () => clearTimeout(timer)
  }, [load, query])

  if (!user?.is_admin) {
    return <p className="py-10 text-center text-muted">Halaman ini khusus admin.</p>
  }

  const refreshAll = async () => {
    await load()
    window.dispatchEvent(new Event('arunika:zones-moderated'))
  }

  const act = async (zone, action, body) => {
    setBusyId(zone.id)
    setError('')
    try {
      await api(`/admin/zones/${zone.id}/${action}`, { method: 'POST', body })
      setRejectingId(null)
      setReason('')
      setNotice(
        action === 'approve'
          ? { text: `“${zone.name}” disetujui dan sekarang tampil di peta.`, zoneId: zone.id }
          : { text: `“${zone.name}” disembunyikan dari peta.`, zoneId: null },
      )
      await refreshAll()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const saveNew = async (data) => {
    setBusyId('new')
    setFormError('')
    try {
      const created = await api('/quiet-zones', { method: 'POST', body: data })
      setAdding(false)
      setNotice({ text: `“${data.name}” ditambahkan dan langsung tampil di peta.`, zoneId: created.id })
      setStatus('approved')
      await refreshAll()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const saveEdit = async (zone, data) => {
    setBusyId(zone.id)
    setFormError('')
    try {
      await api(`/admin/zones/${zone.id}`, { method: 'PUT', body: data })
      setEditingId(null)
      setNotice({ text: `Perubahan “${data.name}” disimpan.`, zoneId: zone.status === 'approved' ? zone.id : null })
      await refreshAll()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const toForm = (z) => ({
    name: z.name,
    category: z.category,
    address: z.address ?? '',
    description: z.description ?? '',
    latitude: String(z.latitude),
    longitude: String(z.longitude),
  })

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard admin</h1>
          <p className="mt-1 text-muted">Kelola tempat di peta: tambah, ubah, dan tinjau usulan dari pengguna.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/peta" className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium hover:bg-line/60">
            Lihat peta
          </Link>
          <button
            type="button"
            onClick={() => {
              setAdding((v) => !v)
              setEditingId(null)
              setFormError('')
            }}
            className="rounded-full bg-sun px-4 py-2 text-sm font-semibold text-ink hover:bg-sun/85"
          >
            {adding ? 'Tutup form' : '+ Tambah tempat'}
          </button>
        </div>
      </header>

      {notice && (
        <p role="status" className="rounded-xl bg-sage/15 px-3 py-2 text-sm text-sage-deep">
          {notice.text}{' '}
          {notice.zoneId && (
            <Link to={`/peta?zone=${notice.zoneId}`} className="font-semibold underline">
              Lihat di peta →
            </Link>
          )}
        </p>
      )}

      {adding && (
        <ZoneForm
          initial={EMPTY_ZONE}
          showMiniMap
          submitLabel="Tambahkan ke peta"
          busy={busyId === 'new'}
          error={formError}
          onSave={saveNew}
          onCancel={() => setAdding(false)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Status tempat" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={status === t.key}
              onClick={() => {
                setStatus(t.key)
                setZones(null)
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                status === t.key ? 'bg-sage-deep text-white' : 'border border-line bg-paper hover:bg-line/60'
              }`}
            >
              {t.label} <span className="opacity-80">({counts[t.key]})</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setZones(null)
          }}
          placeholder="Cari nama tempat…"
          aria-label="Cari nama tempat"
          className="w-full rounded-full border border-line bg-paper px-4 py-1.5 text-sm sm:w-56"
        />
      </div>

      {error && <p role="alert" className="text-sm text-clay">{error}</p>}
      {!zones && !error && <p className="py-6 text-center text-muted">Memuat…</p>}

      {zones && zones.length === 0 && (
        <p className="rounded-2xl border border-line bg-paper p-5 text-sm text-muted">
          {query
            ? 'Tidak ada tempat dengan nama itu.'
            : status === 'pending'
              ? 'Tidak ada usulan yang menunggu. Semua sudah ditinjau.'
              : 'Belum ada data di tab ini.'}
        </p>
      )}

      <ul className="space-y-3">
        {zones?.map((z) => (
          <li key={z.id} className="rounded-2xl border border-line bg-paper p-4">
            {editingId === z.id ? (
              <ZoneForm
                initial={toForm(z)}
                showMiniMap
                busy={busyId === z.id}
                error={formError}
                onSave={(data) => saveEdit(z, data)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold">{z.name}</p>
                    <p className="text-sm text-muted">
                      {CATEGORY_LABEL[z.category] ?? z.category}
                      {z.creator ? ` · diusulkan ${z.creator.name}` : ''} · {formatDate(z.created_at)}
                    </p>
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${z.latitude}&mlon=${z.longitude}#map=18/${z.latitude}/${z.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-line/60"
                  >
                    Lihat lokasi ↗
                  </a>
                </div>

                {z.address && <p className="mt-2 text-sm">{z.address}</p>}
                {z.description && <p className="mt-1 text-sm text-muted">{z.description}</p>}
                <p className="mt-1 text-xs text-muted">
                  {Number(z.latitude).toFixed(5)}, {Number(z.longitude).toFixed(5)}
                </p>
                {z.status === 'rejected' && z.rejection_reason && (
                  <p className="mt-2 text-sm text-clay">Alasan: {z.rejection_reason}</p>
                )}

                {rejectingId === z.id ? (
                  <div className="mt-3 space-y-2">
                    <label htmlFor={`reason-${z.id}`} className="block text-sm font-medium">
                      Alasan (opsional, terlihat oleh pengusul)
                    </label>
                    <input
                      id={`reason-${z.id}`}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={255}
                      placeholder="Mis. lokasi sudah ada atau tempat tidak tenang"
                      className={field}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === z.id}
                        onClick={() => act(z, 'reject', { reason })}
                        className="rounded-full bg-clay px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        Konfirmasi
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="rounded-full border border-line px-4 py-1.5 text-sm font-medium hover:bg-line/60"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {z.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === z.id}
                        onClick={() => act(z, 'approve')}
                        className="rounded-full bg-sage-deep px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {z.status === 'rejected' ? 'Tampilkan lagi' : 'Setujui'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(z.id)
                        setAdding(false)
                        setFormError('')
                      }}
                      className="rounded-full border border-line px-4 py-1.5 text-sm font-medium hover:bg-line/60"
                    >
                      Ubah data
                    </button>
                    {z.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyId === z.id}
                        onClick={() => {
                          setRejectingId(z.id)
                          setReason('')
                        }}
                        className="rounded-full border border-line px-4 py-1.5 text-sm font-medium hover:bg-line/60 disabled:opacity-60"
                      >
                        {z.status === 'approved' ? 'Sembunyikan' : 'Tolak'}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
