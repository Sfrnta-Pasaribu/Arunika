import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext.jsx'
import { ENERGY_LABEL, formatDateTime } from '../lib/format'
import Avatar from '../components/Avatar.jsx'

const ZONE_STATUS = {
  pending: { label: 'Menunggu persetujuan', cls: 'bg-sun/25 text-sun-deep' },
  approved: { label: 'Disetujui', cls: 'bg-sage/30 text-sage-deep' },
  rejected: { label: 'Ditolak', cls: 'bg-clay/20 text-clay' },
}

const monthYear = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })

/** Potong tengah menjadi persegi, kecilkan ke 400 px, lalu jadikan JPEG (data URL). */
function resizeToSquare(file, size = 400) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Berkas tidak bisa dibaca sebagai gambar. Pakai JPG, PNG, atau WebP.'))
    }
    img.src = url
  })
}

export default function ProfilePage() {
  const { id } = useParams()
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', bio: '' })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const fileRef = useRef(null)
  const [myZones, setMyZones] = useState([])

  const isOwn = Boolean(user) && Number(id) === user.id

  useEffect(() => {
    let cancelled = false
    setProfile(null)
    setError('')
    setEditing(false)
    api(`/users/${id}`)
      .then((p) => {
        if (!cancelled) setProfile(p)
      })
      .catch((err) => {
        if (!cancelled) setError(err.status === 404 ? 'Profil tidak ditemukan.' : err.message)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!isOwn) {
      setMyZones([])
      return
    }
    api('/me/zones')
      .then(setMyZones)
      .catch(() => setMyZones([]))
  }, [isOwn, id])

  const startEdit = () => {
    setForm({ name: profile.name, bio: profile.bio ?? '' })
    setFormError('')
    setEditing(true)
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const updated = await api('/me', { method: 'PUT', body: { name: form.name, bio: form.bio } })
      setProfile((p) => ({ ...p, name: updated.name, bio: updated.bio }))
      if (setUser) setUser(updated)
      setEditing(false)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const applyUser = (updated) => {
    setProfile((p) => ({ ...p, avatar_url: updated.avatar_url }))
    if (setUser) setUser(updated)
  }

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    if (!file.type.startsWith('image/')) {
      setPhotoError('Pilih berkas gambar (JPG, PNG, atau WebP).')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setPhotoError('Gambar terlalu besar. Pilih yang di bawah 15 MB.')
      return
    }
    setPhotoBusy(true)
    try {
      const dataUrl = await resizeToSquare(file)
      applyUser(await api('/me/avatar', { method: 'POST', body: { avatar: dataUrl } }))
    } catch (err) {
      setPhotoError(err.message)
    } finally {
      setPhotoBusy(false)
    }
  }

  const removePhoto = async () => {
    setPhotoError('')
    setPhotoBusy(true)
    try {
      applyUser(await api('/me/avatar', { method: 'DELETE' }))
    } catch (err) {
      setPhotoError(err.message)
    } finally {
      setPhotoBusy(false)
    }
  }

  if (error) return <p role="alert" className="py-10 text-center text-clay">{error}</p>
  if (!profile) return <p className="py-10 text-center text-muted">Memuat…</p>

  const stats = [
    { label: 'Sesi yang dibuat', value: profile.stats.hosted },
    { label: 'Sesi yang diikuti', value: profile.stats.joined },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex w-24 shrink-0 flex-col items-center gap-2">
            <Avatar name={profile.name} url={profile.avatar_url} className="h-24 w-24 text-3xl" />
            {isOwn && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPickPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileRef.current?.click()}
                  className="rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-line/60 disabled:opacity-60"
                >
                  {photoBusy ? 'Memproses…' : profile.avatar_url ? 'Ganti foto' : 'Unggah foto'}
                </button>
                {profile.avatar_url && !photoBusy && (
                  <button type="button" onClick={removePhoto} className="text-xs text-muted underline hover:text-clay">
                    Hapus foto
                  </button>
                )}
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            {editing ? (
              <form onSubmit={save} className="space-y-3">
                <div>
                  <label htmlFor="p-name" className="block text-sm font-medium">Nama</label>
                  <input
                    id="p-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={80}
                    required
                    className="mt-1 w-full rounded-lg border border-line bg-cream px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="p-bio" className="block text-sm font-medium">Tentang kamu</label>
                  <textarea
                    id="p-bio"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    maxLength={300}
                    rows={3}
                    placeholder="Ceritakan singkat: suka tempat seperti apa, atau kegiatan apa untuk menjeda layar."
                    className="mt-1 w-full rounded-lg border border-line bg-cream px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-right text-xs text-muted">{form.bio.length}/300</p>
                </div>
                {formError && <p role="alert" className="text-sm text-clay">{formError}</p>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-sage-deep px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {saving ? 'Menyimpan…' : 'Simpan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-line/60"
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold sm:text-3xl">{profile.name}</h1>
                  {isOwn && (
                    <span className="rounded-full bg-sun/30 px-2 py-0.5 text-xs font-medium text-sun-deep">Profilmu</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted">
                  Bergabung sejak {monthYear.format(new Date(profile.joined_at))}
                </p>
                <p className="mt-3 text-sm leading-relaxed">
                  {profile.bio || (
                    <span className="text-muted">
                      {isOwn ? 'Kamu belum menulis apa-apa tentang dirimu.' : 'Belum ada deskripsi.'}
                    </span>
                  )}
                </p>
                {isOwn && (
                  <button
                    type="button"
                    onClick={startEdit}
                    className="mt-4 rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-line/60"
                  >
                    Ubah profil
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {photoError && (
          <p role="alert" className="mt-3 text-sm text-clay">
            {photoError}
          </p>
        )}
      </section>

      <dl className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-paper p-4">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>

      {isOwn && myZones.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-semibold">Usulan zonamu</h2>
          <ul className="space-y-2">
            {myZones.map((z) => {
              const st = ZONE_STATUS[z.status] ?? ZONE_STATUS.pending
              return (
                <li key={z.id} className="rounded-2xl border border-line bg-paper p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{z.name}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                  </div>
                  {z.status === 'rejected' && z.rejection_reason && (
                    <p className="mt-1 text-sm text-muted">Alasan: {z.rejection_reason}</p>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-xl font-semibold">Sesi mendatang dari {isOwn ? 'kamu' : profile.name.split(' ')[0]}</h2>
        {profile.upcoming.length === 0 ? (
          <p className="rounded-2xl border border-line bg-paper p-4 text-sm text-muted">
            Belum ada sesi mendatang.{' '}
            {isOwn && (
              <Link to="/meetups" className="font-medium text-sage-deep underline">
                Buat sesi
              </Link>
            )}
          </p>
        ) : (
          <ul className="space-y-3">
            {profile.upcoming.map((m) => (
              <li key={m.id} className="rounded-2xl border border-line bg-paper p-4">
                <p className="font-semibold">{m.title}</p>
                <p className="mt-1 text-sm text-muted">
                  {m.activity_type} · {ENERGY_LABEL[m.energy_level] ?? m.energy_level} · {formatDateTime(m.starts_at)}
                </p>
                <p className="mt-1 text-sm">
                  {m.zone && (
                    <Link to={`/zones/${m.quiet_zone_id}`} className="underline decoration-sun underline-offset-2">
                      {m.zone.name}
                    </Link>
                  )}
                  <span className="text-muted"> · {m.participants_count} / {m.capacity} peserta</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
