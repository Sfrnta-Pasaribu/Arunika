import { useState } from 'react'
import { api } from '../lib/api'
import { COMFORT_SCALE } from '../lib/format'

const KEYS = ['noise_level', 'crowd_level', 'lighting_level']

export default function ReportForm({ zoneId, onDone }) {
  const [values, setValues] = useState({ noise_level: 2, crowd_level: 2, lighting_level: 3 })
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api(`/quiet-zones/${zoneId}/reports`, { method: 'POST', body: { ...values, note: note || null } })
      setNote('')
      onDone?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {KEYS.map((key) => {
        const scale = COMFORT_SCALE[key]
        return (
          <div key={key}>
            <label htmlFor={key} className="flex justify-between text-sm font-medium">
              <span>{scale.label}</span>
              <span className="text-muted">{values[key]} / 5</span>
            </label>
            <input
              id={key}
              type="range"
              min="1"
              max="5"
              step="1"
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: Number(e.target.value) })}
              className="mt-1 w-full accent-sage-deep"
            />
            <div className="flex justify-between text-xs text-muted">
              <span>{scale.low}</span>
              <span>{scale.high}</span>
            </div>
          </div>
        )
      })}

      <div>
        <label htmlFor="note" className="text-sm font-medium">
          Catatan singkat (opsional)
        </label>
        <textarea
          id="note"
          rows={2}
          maxLength={280}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: bangku di sisi timur paling teduh."
          className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
        />
      </div>

      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60"
      >
        {busy ? 'Mengirim…' : 'Kirim laporan'}
      </button>
    </form>
  )
}
