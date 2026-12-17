import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'

const DURATIONS = [10, 15, 25, 45]
const CALM_LABELS = ['Sangat gelisah', 'Gelisah', 'Biasa saja', 'Tenang', 'Sangat tenang']
const BREAK_IDEAS = [
  {
    id: 'breath',
    title: 'Tarik napas',
    text: 'Tarik perlahan 4 hitungan, lalu embuskan pelan 6 hitungan agar bahu lebih rileks.',
  },
  {
    id: 'water',
    title: 'Minum air',
    text: 'Ambil segelas air putih atau teh hangat untuk menyegarkan tubuh sejenak.',
  },
  {
    id: 'look',
    title: 'Lihat sekitar',
    text: 'Alihkan pandangan ke titik jauh, langit, atau pepohonan agar mata beristirahat.',
  },
]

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
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="rounded-2xl border border-line/80 bg-paper/75 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3 sm:gap-5">
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-semibold sm:text-[1.75rem]">Jeda layar</h1>
            <p className="mt-1 max-w-xl text-sm leading-snug text-muted">
              Simpan ponselmu sejenak. Hitung mundur dijalankan di sini, sisanya tinggal kamu nikmati.
            </p>
          </div>
          <TeaAndPhoneIllustration />
        </div>
      </section>

      {error && <p role="alert" className="text-sm text-clay">{error}</p>}

      {summary && !session && (
        <section role="status" className="rounded-2xl border border-sage/30 bg-sage/15 p-4 sm:p-5">
          <h2 className="text-xl font-semibold">Jeda selesai. Terima kasih sudah berhenti sejenak.</h2>
          <p className="mt-1 text-sm">
            {summary.calm_before && summary.calm_after
              ? `Rasa tenangmu bergeser dari ${summary.calm_before} ke ${summary.calm_after}.`
              : 'Refleksimu sudah tersimpan.'}{' '}
            <Link to="/progress" className="font-medium text-sage-deep underline underline-offset-2">Lihat perkembangan</Link>
          </p>
        </section>
      )}

      <div className="grid items-start gap-5 md:grid-cols-[1.15fr_0.85fr]">
        <div className="min-w-0">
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

        <aside className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-line bg-paper p-4 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)] sm:p-5">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-sage-deep uppercase">
              <CheckInPinIcon />
              <span>Status check-in</span>
            </div>
            {checkIn ? (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm leading-relaxed">
                  Kamu sedang check-in di{' '}
                  <Link
                    to={`/zones/${checkIn.quiet_zone_id}`}
                    className="font-medium underline decoration-sun underline-offset-2 hover:text-sage-deep"
                  >
                    {checkIn.zone?.name}
                  </Link>
                </p>
                <button
                  type="button"
                  disabled={busy || Boolean(session)}
                  onClick={checkOut}
                  className="cursor-pointer rounded-full border border-line bg-cream/70 px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-sage/50 hover:bg-line/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Check-out
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Belum check-in.{' '}
                <Link to="/peta" className="font-medium text-sage-deep underline underline-offset-2">
                  Pilih zona di peta
                </Link>{' '}
                lalu tekan “Check-in di sini”. Kamu tetap bisa memulai jeda layar tanpa check-in.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-line/80 bg-paper/80 p-4 sm:p-5">
            <h2 className="text-base font-semibold">3 ide kegiatan selama jeda</h2>
            <p className="mt-0.5 text-xs text-muted">Hal sederhana untuk mengisi waktu tanpa menatap layar.</p>
            <ul className="mt-3 space-y-2.5">
              {BREAK_IDEAS.map((idea) => (
                <li key={idea.id} className="flex items-start gap-3 rounded-xl border border-line/70 bg-cream/60 px-3 py-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sun/20 text-sage-deep">
                    <BreakIdeaIcon kind={idea.id} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug">{idea.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{idea.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}

function CalmPicker({ id, value, onChange, label }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2" id={id}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n
          return (
            <button
              key={n}
              type="button"
              aria-pressed={active}
              title={CALM_LABELS[n - 1]}
              onClick={() => onChange(active ? null : n)}
              className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all duration-200 sm:min-w-[3.25rem] sm:px-3 ${
                active
                  ? 'bg-sage-deep text-white shadow-xs'
                  : 'border border-line bg-paper text-ink hover:border-sage/50 hover:bg-line/50'
              }`}
            >
              <CalmFaceIcon level={n} />
              <span>{n}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {value ? `${value} · ${CALM_LABELS[value - 1]}` : '1 = sangat gelisah, 5 = sangat tenang'}
      </p>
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
    <section className="space-y-5 rounded-2xl border border-line bg-paper p-5 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)]">
      <div>
        <h2 className="text-xl font-semibold">Mulai jeda layar</h2>
        <p className="mt-0.5 text-xs text-muted">Pilih durasi yang terasa paling nyaman saat ini.</p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Berapa lama?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={minutes === d}
              onClick={() => setMinutes(d)}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                minutes === d
                  ? 'bg-sage-deep text-white shadow-xs'
                  : 'border border-line bg-paper text-ink hover:border-sage/50 hover:bg-line/50'
              }`}
            >
              {d} menit
            </button>
          ))}
        </div>
      </fieldset>

      <CalmPicker id="calm-before" label="Seberapa tenang perasaanmu sekarang? (opsional)" value={calmBefore} onChange={setCalmBefore} />

      <button
        type="button"
        disabled={busy}
        onClick={start}
        className="w-full cursor-pointer rounded-full bg-sun px-6 py-2.5 text-sm font-semibold text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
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

  const totalMs = Math.max(1, session.planned_minutes * 60000)
  const progress = Math.min(1, Math.max(0, (totalMs - remaining) / totalMs))
  const radius = 100
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)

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
    <section className="space-y-5 rounded-2xl border border-line bg-paper p-5 text-center shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)] sm:p-6">
      <div className="flex justify-center">
        <div className="relative flex h-56 w-56 items-center justify-center">
          <svg viewBox="0 0 224 224" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="112" cy="112" r={radius} fill="none" strokeWidth="8" className="stroke-line/70" />
            <circle
              cx="112"
              cy="112"
              r={radius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="stroke-sage-deep transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <div className="breathe flex h-44 w-44 flex-col items-center justify-center rounded-full bg-gradient-to-br from-sun/35 via-cream to-sage/35 shadow-inner">
            <span className="font-display text-5xl font-semibold tabular-nums text-ink" aria-live="off">
              {pad(mm)}:{pad(ss)}
            </span>
            <span className="mt-1 text-xs font-medium text-muted">
              {done ? 'Selesai' : `Target ${session.planned_minutes} menit`}
            </span>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted" role="status">
        {done ? 'Waktumu selesai. Bagaimana rasanya?' : 'Tarik napas pelan. Ponsel boleh menunggu.'}
      </p>

      {!showForm && (
        <button
          type="button"
          onClick={() => setClosing(true)}
          className="cursor-pointer text-sm font-medium text-muted underline underline-offset-2 hover:text-ink"
        >
          Akhiri lebih awal
        </button>
      )}

      {showForm && (
        <div className="space-y-4 border-t border-line/70 pt-4 text-left">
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
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm focus:border-sage-deep focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={finish}
              className="cursor-pointer rounded-full bg-sage-deep px-5 py-2 text-sm font-medium text-white shadow-xs transition-all duration-200 hover:bg-sage-deep/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Menyimpan…' : 'Simpan dan selesai'}
            </button>
            {!done && (
              <button
                type="button"
                onClick={() => setClosing(false)}
                className="cursor-pointer text-sm text-muted underline underline-offset-2 hover:text-ink"
              >
                Lanjutkan jeda
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function CalmFaceIcon({ level }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      {level === 5 ? (
        <>
          <path d="M6.5 8.5Q7.5 7.5 8.5 8.5" strokeLinecap="round" />
          <path d="M11.5 8.5Q12.5 7.5 13.5 8.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="7.4" cy="8.2" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="12.6" cy="8.2" r="0.8" fill="currentColor" stroke="none" />
        </>
      )}
      {level === 1 && <path d="M6.8 13.5Q10 10.8 13.2 13.5" strokeLinecap="round" />}
      {level === 2 && <path d="M7.2 13Q10 11.6 12.8 13" strokeLinecap="round" />}
      {level === 3 && <line x1="7.2" y1="12.5" x2="12.8" y2="12.5" strokeLinecap="round" />}
      {level === 4 && <path d="M7 11.8Q10 13.8 13 11.8" strokeLinecap="round" />}
      {level === 5 && <path d="M6.6 11.5Q10 14.3 13.4 11.5" strokeLinecap="round" />}
    </svg>
  )
}

function CheckInPinIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
      <path d="M8 14s4.5-4 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 10 8 14 8 14Z" strokeLinejoin="round" />
      <circle cx="8" cy="6.5" r="1.4" />
    </svg>
  )
}

function BreakIdeaIcon({ kind }) {
  if (kind === 'breath') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
        <path d="M3 8h9.5a2.2 2.2 0 1 0-2.2-2.2" strokeLinecap="round" />
        <path d="M3 12h12a2 2 0 1 1-2 2" strokeLinecap="round" />
        <path d="M5 15.5h5" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === 'water') {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
        <path d="M10 3.2C10 3.2 5 8.6 5 12a5 5 0 0 0 10 0c0-3.4-5-8.8-5-8.8Z" strokeLinejoin="round" />
        <path d="M8 13.2a2.2 2.2 0 0 0 2 1.5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
      <path d="M2.5 10s2.8-4.5 7.5-4.5S17.5 10 17.5 10s-2.8 4.5-7.5 4.5S2.5 10 2.5 10Z" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="2.1" />
    </svg>
  )
}

function TeaAndPhoneIllustration() {
  return (
    <svg
      viewBox="0 0 180 112"
      aria-hidden="true"
      className="h-20 w-28 shrink-0 sm:-my-2 sm:h-32 sm:w-48"
    >
      {/* Matahari fajar lembut di latar */}
      <circle cx="92" cy="52" r="32" className="fill-sun/25" />
      <circle cx="92" cy="52" r="21" className="fill-sun/45" />
      <path d="M74 58 A18 18 0 0 1 110 58 Z" className="fill-sun" />
      <g strokeWidth="2.2" strokeLinecap="round" className="stroke-sun">
        <line x1="92" y1="32" x2="92" y2="25" />
        <line x1="74" y1="40" x2="69" y2="35" />
        <line x1="110" y1="40" x2="115" y2="35" />
      </g>

      {/* Meja pagi yang hangat */}
      <path d="M14 78 Q90 70 166 78 L166 102 L14 102 Z" className="fill-sage/25" />
      <line x1="16" y1="78" x2="164" y2="78" strokeWidth="2" strokeLinecap="round" className="stroke-sage-deep/45" />

      {/* Secangkir teh hangat */}
      <g transform="translate(34, 46)">
        {/* Uap teh */}
        <path d="M12 10 Q10 5 13 1" fill="none" strokeWidth="1.6" strokeLinecap="round" className="stroke-sage-deep/55" />
        <path d="M20 9 Q18 4 21 0" fill="none" strokeWidth="1.6" strokeLinecap="round" className="stroke-sage-deep/55" />
        {/* Tatakan cangkir */}
        <ellipse cx="17" cy="36" rx="17" ry="3.5" className="fill-line" />
        {/* Badan cangkir & gagang */}
        <path d="M30 18 Q37 18 37 24 Q37 30 29 30" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-sage-deep" />
        <path d="M5 15 H29 L27 32 C26.5 35 7.5 35 7 32 Z" className="fill-paper stroke-sage-deep" strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="17" cy="15" rx="12" ry="2.8" className="fill-sun/65 stroke-sage-deep" strokeWidth="1.6" />
      </g>

      {/* Ponsel yang ditelungkupkan dengan tenang */}
      <g transform="translate(100, 68)">
        <ellipse cx="26" cy="20" rx="26" ry="4" className="fill-sage-deep/20" />
        <path
          d="M6 12 L42 6 C46 5.5 49 7.5 51 10 L54 14 C55 16 53 18 49 18.5 L12 24 C8 24.5 5 22.5 3 19 L1 16 C0 14 2 12.5 6 12 Z"
          className="fill-sage-deep stroke-ink/70"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Modul kamera di bagian belakang ponsel */}
        <rect x="36" y="10" width="9" height="5" rx="1.5" transform="rotate(-9 36 10)" className="fill-paper/90" />
        <circle cx="40" cy="12" r="1.2" className="fill-sun" />
      </g>
    </svg>
  )
}
