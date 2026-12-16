import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'

const DURATIONS = [10, 15, 25, 45]
const CALM_LABELS = ['Sangat gelisah', 'Gelisah', 'Biasa saja', 'Tenang', 'Sangat tenang']

function pad(n) {
  return String(n).padStart(2, '0')
}

export default function SessionPage() {
  const [checkIn, setCheckIn] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [summary, setSummary] = useState(null)

  const load = useCallback(async () => {
    try {
      const [ci, us] = await Promise.all([api('/check-ins'), api('/unplug-sessions')])
      setCheckIn(ci.data.find((c) => !c.checked_out_at) || null)
      setSession(us.data.find((s) => !s.ended_at) || null)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // detak per detik hanya saat ada timer aktif
  useEffect(() => {
    if (!session) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [session])

  async function checkOut() {
    setBusy(true)
    try {
      await api(`/check-ins/${checkIn.id}/checkout`, { method: 'PATCH' })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p className="py-10 text-center text-muted">Memuat…</p>

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Jeda layar</h1>
        <p className="mt-1 text-muted">Simpan ponselmu sejenak. Hitung mundur dijalankan di sini, sisanya tinggal kamu nikmati.</p>
      </header>

      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      <section className="rounded-2xl border border-line bg-paper p-4">
        {checkIn ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              Kamu sedang check-in di <Link to={`/zones/${checkIn.quiet_zone_id}`} className="font-medium underline decoration-sun underline-offset-2">{checkIn.zone?.name}</Link>
            </p>
            <button type="button" disabled={busy || Boolean(session)} onClick={checkOut} className="rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:bg-line/60 disabled:opacity-50">
              Check-out
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted">
            Belum check-in. <Link to="/" className="font-medium text-sage-deep underline">Pilih zona di peta</Link> lalu tekan “Check-in di sini”. Kamu tetap bisa memulai jeda layar tanpa check-in.
          </p>
        )}
      </section>

      {summary && !session && (
        <section role="status" className="rounded-2xl bg-sage/15 p-5">
          <h2 className="text-xl font-semibold">Jeda selesai. Terima kasih sudah berhenti sejenak.</h2>
          <p className="mt-1 text-sm">
            {summary.calm_before && summary.calm_after
              ? `Rasa tenangmu bergeser dari ${summary.calm_before} ke ${summary.calm_after}.`
              : 'Refleksimu sudah tersimpan.'}{' '}
            <Link to="/progress" className="font-medium text-sage-deep underline">Lihat perkembangan</Link>
          </p>
        </section>
      )}

      {session ? (
        <ActiveSession
          session={session}
          now={now}
          onFinished={(finished) => {
            setSummary(finished)
            setSession(null)
            load()
          }}
          onError={setError}
        />
      ) : (
        <StartForm
          checkInId={checkIn?.id}
          onStarted={(s) => {
            setSummary(null)
            setSession(s)
            setNow(Date.now())
          }}
          onError={setError}
        />
      )}
    </div>
  )
}

function CalmPicker({ id, value, onChange, label }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2" id={id}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            title={CALM_LABELS[n - 1]}
            onClick={() => onChange(value === n ? null : n)}
            className={`h-10 w-10 rounded-full text-sm font-medium ${
              value === n ? 'bg-sage-deep text-white' : 'border border-line bg-paper hover:bg-line/60'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">1 = sangat gelisah, 5 = sangat tenang</p>
    </fieldset>
  )
}

function StartForm({ checkInId, onStarted, onError }) {
  const [minutes, setMinutes] = useState(15)
  const [calmBefore, setCalmBefore] = useState(null)
  const [busy, setBusy] = useState(false)

  async function start() {
    setBusy(true)
    onError('')
    try {
      const s = await api('/unplug-sessions', {
        method: 'POST',
        body: { planned_minutes: minutes, check_in_id: checkInId ?? null, calm_before: calmBefore },
      })
      onStarted(s)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-line bg-paper p-5">
      <h2 className="text-xl font-semibold">Mulai jeda layar</h2>

      <fieldset>
        <legend className="text-sm font-medium">Berapa lama?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={minutes === d}
              onClick={() => setMinutes(d)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                minutes === d ? 'bg-sage-deep text-white' : 'border border-line bg-paper hover:bg-line/60'
              }`}
            >
              {d} menit
            </button>
          ))}
        </div>
      </fieldset>

      <CalmPicker id="calm-before" label="Seberapa tenang perasaanmu sekarang? (opsional)" value={calmBefore} onChange={setCalmBefore} />

      <button type="button" disabled={busy} onClick={start} className="rounded-full bg-sun px-6 py-2.5 text-sm font-semibold text-ink hover:bg-sun/80 disabled:opacity-60">
        {busy ? 'Memulai…' : 'Mulai sekarang'}
      </button>
    </section>
  )
}

function ActiveSession({ session, now, onFinished, onError }) {
  const endsAt = new Date(session.started_at).getTime() + session.planned_minutes * 60000
  const remaining = Math.max(0, endsAt - now)
  const done = remaining === 0
  const mm = Math.floor(remaining / 60000)
  const ss = Math.floor((remaining % 60000) / 1000)

  const [closing, setClosing] = useState(false)
  const [calmAfter, setCalmAfter] = useState(null)
  const [reflection, setReflection] = useState('')
  const [busy, setBusy] = useState(false)

  const showForm = done || closing

  async function finish() {
    setBusy(true)
    onError('')
    try {
      const finished = await api(`/unplug-sessions/${session.id}/finish`, {
        method: 'PATCH',
        body: { completed: done, calm_after: calmAfter, reflection: reflection || null },
      })
      onFinished(finished)
    } catch (err) {
      onError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-line bg-paper p-6 text-center">
      <div className="flex justify-center">
        <div className="breathe flex h-56 w-56 items-center justify-center rounded-full bg-gradient-to-br from-sun/70 to-sage/70">
          <span className="font-display text-5xl font-semibold tabular-nums" aria-live="off">
            {pad(mm)}:{pad(ss)}
          </span>
        </div>
      </div>

      <p className="text-muted" role="status">
        {done ? 'Waktumu selesai. Bagaimana rasanya?' : 'Tarik napas pelan. Ponsel boleh menunggu.'}
      </p>

      {!showForm && (
        <button type="button" onClick={() => setClosing(true)} className="text-sm font-medium text-muted underline">
          Akhiri lebih awal
        </button>
      )}

      {showForm && (
        <div className="space-y-4 text-left">
          <CalmPicker id="calm-after" label="Seberapa tenang perasaanmu sekarang?" value={calmAfter} onChange={setCalmAfter} />
          <div>
            <label htmlFor="reflection" className="text-sm font-medium">Catatan refleksi singkat (opsional)</label>
            <textarea
              id="reflection"
              rows={3}
              maxLength={500}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Apa yang kamu rasakan atau perhatikan?"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={finish} className="rounded-full bg-sage-deep px-5 py-2 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-60">
              {busy ? 'Menyimpan…' : 'Simpan dan selesai'}
            </button>
            {!done && (
              <button type="button" onClick={() => setClosing(false)} className="text-sm text-muted underline">
                Lanjutkan jeda
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
