import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'

export default function ProgressPage() {
  const [stats, setStats] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api('/me/stats'), api('/unplug-sessions')])
      .then(([s, h]) => {
        setStats(s)
        setHistory(h.data.filter((x) => x.ended_at))
      })
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <p role="alert" className="py-10 text-center text-clay">{error}</p>
  if (!stats) return <p className="py-10 text-center text-muted">Memuat…</p>

  const gain = stats.avg_calm_gain
  const cards = [
    {
      key: 'sessions',
      label: 'Sesi jeda',
      value: stats.total_sessions,
      cardClass: 'border-sun/30 bg-sun/10',
      iconClass: 'bg-sun/25 text-sun-deep',
    },
    {
      key: 'minutes',
      label: 'Menit tanpa layar',
      value: stats.total_minutes,
      cardClass: 'border-sage/30 bg-sage/12',
      iconClass: 'bg-sage/25 text-sage-deep',
    },
    {
      key: 'zones',
      label: 'Zona dikunjungi',
      value: stats.zones_visited,
      cardClass: 'border-sage/25 bg-mist/65',
      iconClass: 'bg-paper text-sage-deep',
    },
    {
      key: 'gain',
      label: 'Rata-rata kenaikan tenang',
      value: gain === null ? '–' : `${gain > 0 ? '+' : ''}${gain}`,
      cardClass: 'border-clay/25 bg-clay/10',
      iconClass: 'bg-clay/20 text-clay',
    },
  ]

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line/80 bg-paper/75 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3 sm:gap-5">
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-semibold sm:text-[1.75rem]">Perkembangan rasa tenang</h1>
            <p className="mt-1 max-w-xl text-sm leading-snug text-muted">
              Langkah kecil yang kamu ambil, tercatat dari waktu ke waktu.
            </p>
          </div>
          <SproutDawnIllustration />
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`min-w-0 rounded-2xl border p-3.5 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.04)] sm:p-4 ${c.cardClass}`}
          >
            <div className="flex items-start justify-between gap-2">
              <dt className="text-xs leading-snug font-medium text-muted">{c.label}</dt>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${c.iconClass}`}>
                <StatIcon kind={c.key} />
              </span>
            </div>
            <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink sm:text-3xl">{c.value}</dd>
          </div>
        ))}
      </dl>

      <section className="rounded-2xl border border-line bg-paper p-4 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)] sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Sebelum dan sesudah jeda</h2>
          {stats.calm_trend.length > 0 && (
            <span className="text-xs text-muted">Skala tenang 1–5</span>
          )}
        </div>
        {stats.calm_trend.length === 0 ? (
          <EmptyState
            kind="chart"
            title="Belum ada catatan grafik tenang"
            message="Mulai satu sesi jeda layar dan isi tingkat tenangmu sebelum serta sesudah berhenti sejenak."
          />
        ) : (
          <TrendChart points={stats.calm_trend} />
        )}
      </section>

      <section className="rounded-2xl border border-line bg-paper p-4 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Riwayat refleksi</h2>
          {history.length > 0 && (
            <span className="text-xs text-muted">{history.length} sesi tercatat</span>
          )}
        </div>
        {history.length === 0 ? (
          <EmptyState
            kind="journal"
            title="Belum ada riwayat refleksi"
            message="Setiap jeda kecil tetap berarti. Coba luangkan waktu sebentar tanpa layar dan tulis hal sederhana yang kamu rasakan."
          />
        ) : (
          <ul className="space-y-2.5">
            {history.map((s) => (
              <li
                key={s.id}
                className="rounded-xl border border-line/80 bg-cream/55 px-4 py-3 text-sm transition-colors hover:border-sage/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{formatDate(s.started_at)}</span>
                    <span className="text-xs text-muted">· {s.planned_minutes} menit</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium ${
                        s.completed ? 'bg-sage/20 text-sage-deep' : 'bg-mist text-muted'
                      }`}
                    >
                      {s.completed ? 'Selesai' : 'Diakhiri lebih awal'}
                    </span>
                    {s.calm_before && s.calm_after && (
                      <span className="rounded-full bg-sun/25 px-2.5 py-0.5 font-medium text-sun-deep">
                        Tenang {s.calm_before} → {s.calm_after}
                      </span>
                    )}
                  </div>
                </div>
                {s.reflection && (
                  <p className="mt-2 border-l-2 border-sun/60 pl-3 text-sm leading-relaxed text-ink/90 break-words">
                    {s.reflection}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function EmptyState({ kind, title, message }) {
  return (
    <div className="mt-3 flex flex-col items-center rounded-xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center">
      <EmptyIllustration kind={kind} />
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">{message}</p>
      <Link
        to="/session"
        className="mt-4 inline-flex items-center rounded-full bg-sun px-4 py-2 text-sm font-medium text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98]"
      >
        Mulai jeda layar
      </Link>
    </div>
  )
}

function EmptyIllustration({ kind }) {
  if (kind === 'chart') {
    return (
      <svg viewBox="0 0 88 56" className="h-14 w-22" aria-hidden="true">
        <circle cx="66" cy="18" r="10" className="fill-sun/30" />
        <rect x="14" y="30" width="10" height="18" rx="3" className="fill-line" />
        <rect x="28" y="22" width="10" height="26" rx="3" className="fill-sage/45" />
        <rect x="44" y="26" width="10" height="22" rx="3" className="fill-line" />
        <rect x="58" y="16" width="10" height="32" rx="3" className="fill-sage-deep/45" />
        <line x1="8" y1="48" x2="80" y2="48" strokeWidth="2" strokeLinecap="round" className="stroke-sage-deep/40" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 88 56" className="h-14 w-22" aria-hidden="true">
      <circle cx="68" cy="16" r="9" className="fill-sun/35" />
      <rect x="20" y="12" width="44" height="34" rx="5" className="fill-paper stroke-sage-deep/50" strokeWidth="1.8" />
      <line x1="42" y1="14" x2="42" y2="44" strokeWidth="1.4" className="stroke-line" />
      <line x1="26" y1="22" x2="37" y2="22" strokeWidth="2" strokeLinecap="round" className="stroke-sun" />
      <line x1="26" y1="29" x2="36" y2="29" strokeWidth="2" strokeLinecap="round" className="stroke-sage/60" />
      <line x1="47" y1="22" x2="58" y2="22" strokeWidth="2" strokeLinecap="round" className="stroke-sage/60" />
      <line x1="47" y1="29" x2="56" y2="29" strokeWidth="2" strokeLinecap="round" className="stroke-line" />
    </svg>
  )
}

function StatIcon({ kind }) {
  if (kind === 'sessions') {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" />
        <path d="M6.5 6v4M9.5 6v4" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === 'minutes') {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
        <circle cx="8" cy="8.5" r="5.2" />
        <path d="M8 5.5v3l2 1.2M6.2 2h3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (kind === 'zones') {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
        <path d="M8 14s4.2-3.8 4.2-7.1a4.2 4.2 0 1 0-8.4 0C3.8 10.2 8 14 8 14Z" strokeLinejoin="round" />
        <circle cx="8" cy="6.8" r="1.4" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4" aria-hidden="true">
      <path d="M2.5 11.5 6 8l2.5 2.5L13.5 5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.5 5h3v3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SproutDawnIllustration() {
  return (
    <svg
      viewBox="0 0 180 112"
      aria-hidden="true"
      className="h-20 w-28 shrink-0 sm:-my-2 sm:h-32 sm:w-48"
    >
      {/* Matahari fajar hangat */}
      <circle cx="116" cy="54" r="32" className="fill-sun/25" />
      <circle cx="116" cy="54" r="22" className="fill-sun/45" />
      <path d="M98 60 A18 18 0 0 1 134 60 Z" className="fill-sun" />
      <g strokeWidth="2.2" strokeLinecap="round" className="stroke-sun">
        <line x1="116" y1="34" x2="116" y2="27" />
        <line x1="98" y1="42" x2="93" y2="37" />
        <line x1="134" y1="42" x2="139" y2="37" />
      </g>

      {/* Bukit lembut & tanah tempat tunas tumbuh */}
      <path d="M10 78 Q58 58 104 74 T170 76 L170 102 L10 102 Z" className="fill-sage/35" />
      <path d="M26 98 Q78 72 130 98 Z" className="fill-sage-deep/30" />
      <line x1="14" y1="98" x2="166" y2="98" strokeWidth="2" strokeLinecap="round" className="stroke-sage-deep/50" />

      {/* Tunas muda tumbuh ke arah cahaya pagi */}
      <path d="M78 86 Q77 64 81 48" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-sage-deep" />
      <path d="M79 66 C66 64 60 54 64 46 C72 47 78 55 79 66 Z" className="fill-sage" />
      <path d="M80 56 C92 52 98 42 94 34 C86 36 81 44 80 56 Z" className="fill-sage-deep/85" />
      <circle cx="81" cy="43" r="2.2" className="fill-sun" />
    </svg>
  )
}

/** Diagram batang berpasangan sederhana (tanpa pustaka tambahan). Skala 1-5. */
function TrendChart({ points }) {
  const W = 560
  const H = 188
  const pad = { l: 24, r: 8, t: 10, b: 26 }
  const innerW = W - pad.l - pad.r
  const innerH = H - pad.t - pad.b
  const group = innerW / points.length
  const bar = Math.min(18, group / 3)
  const y = (v) => pad.t + innerH - (v / 5) * innerH

  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Diagram tingkat tenang sebelum dan sesudah jeda untuk beberapa sesi terakhir">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#eadfce" strokeWidth="1" />
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#6e6760">{v}</text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={pad.t + innerH} y2={pad.t + innerH} stroke="#eadfce" strokeWidth="1.2" />
        {points.map((p, i) => {
          const cx = pad.l + group * i + group / 2
          return (
            <g key={p.id}>
              <rect x={cx - bar - 1.5} y={y(p.calm_before)} width={bar} height={pad.t + innerH - y(p.calm_before)} rx="4" fill="#d7cbb9" />
              <rect x={cx + 1.5} y={y(p.calm_after)} width={bar} height={pad.t + innerH - y(p.calm_after)} rx="4" fill="#3f6a54" />
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill="#6e6760">{formatDate(p.started_at)}</text>
            </g>
          )
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#d7cbb9' }} />
          Sebelum jeda
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#3f6a54' }} />
          Sesudah jeda
        </span>
      </div>
    </div>
  )
}
