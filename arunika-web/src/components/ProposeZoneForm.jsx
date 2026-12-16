import { useState } from 'react'
import { api } from '../lib/api'
import { CATEGORY_LABEL } from '../lib/format'

/** Form usulan zona tenang baru. Koordinat berasal dari titik yang diklik di peta. */
export default function ProposeZoneForm({ pick, onCancel, onCreated }) {
  const [form, setForm] = useState({ name: '', category: 'park', address: '', description: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    if (!pick) return
    setBusy(true)
    setError('')
    try {
      const zone = await api('/quiet-zones', {
        method: 'POST',
        body: {
          ...form,
          address: form.address || null,
          description: form.description || null,
          latitude: Number(pick[0].toFixed(7)),
          longitude: Number(pick[1].toFixed(7)),
        },
      })
      onCreated?.(zone)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm'

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-sun bg-paper p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Usulkan zona tenang baru</h2>
          <p className="text-sm text-muted">
            {pick ? `Titik dipilih (${pick[0].toFixed(4)}, ${pick[1].toFixed(4)}). Klik peta lagi untuk memindahkan.` : 'Klik lokasi di peta untuk menandai tempatnya.'}
          </p>
        </div>
        <button type="button" onClick={onCancel} className="text-sm text-muted underline">Batal</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="zn-name" className="text-sm font-medium">Nama tempat</label>
          <input id="zn-name" required maxLength={120} value={form.name} onChange={set('name')} className={input} />
        </div>
        <div>
          <label htmlFor="zn-cat" className="text-sm font-medium">Jenis</label>
          <select id="zn-cat" value={form.category} onChange={set('category')} className={input}>
            {Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="zn-addr" className="text-sm font-medium">Alamat (opsional)</label>
          <input id="zn-addr" maxLength={255} value={form.address} onChange={set('address')} className={input} />
        </div>
        <div>
          <label htmlFor="zn-desc" className="text-sm font-medium">Catatan (opsional)</label>
          <input id="zn-desc" maxLength={1000} value={form.description} onChange={set('description')} placeholder="Mengapa tempat ini tenang?" className={input} />
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      <button
        type="submit"
        disabled={busy || !pick}
        className="rounded-full bg-sage-deep px-5 py-2 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-50"
      >
        {busy ? 'Menyimpan…' : 'Kirim usulan'}
      </button>
    </form>
  )
}
