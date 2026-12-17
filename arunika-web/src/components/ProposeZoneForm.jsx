import { useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext.jsx'
import ZoneForm from './ZoneForm.jsx'

/**
 * Usulan zona baru dari pengguna (di panel halaman peta).
 * Memakai form yang sama dengan dashboard admin; titik bisa dipilih dengan klik di peta besar.
 */
export default function ProposeZoneForm({ pick, onPointChange, onCancel, onCreated }) {
  const { user } = useAuth()
  const isAdmin = Boolean(user?.is_admin)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(data) {
    setBusy(true)
    setError('')
    try {
      const zone = await api('/quiet-zones', { method: 'POST', body: data })
      onCreated?.(zone)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-sun bg-paper p-4">
      <div>
        <h2 className="text-lg font-semibold">{isAdmin ? 'Tambah zona tenang baru' : 'Usulkan zona tenang baru'}</h2>
        <p className="text-sm text-muted">Isi dari tautan Google Maps, atau klik lokasinya di peta. Titik muncul sebagai lingkaran oranye.</p>
      </div>
      <ZoneForm
        compact
        className="space-y-3"
        pick={pick}
        onPointChange={onPointChange}
        onSave={save}
        onCancel={onCancel}
        busy={busy}
        error={error}
        submitLabel={isAdmin ? 'Tambahkan ke peta' : 'Kirim usulan'}
        note={isAdmin ? 'Sebagai admin, tempat ini langsung tampil di peta.' : 'Usulanmu akan ditinjau admin dulu sebelum tampil di peta.'}
      />
    </section>
  )
}
