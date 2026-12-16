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
    { label: 'Sesi jeda', value: stats.total_sessions },
    { label: 'Menit tanpa layar', value: stats.total_minutes },
    { label: 'Zona dikunjungi', value: stats.zones_visited },
    { label: 'Rata-rata kenaikan tenang', value: gain === null ? '–' : `${gain > 0 ? '+' : ''}${gain}` },
  ]

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Perkembangan rasa tenang</h1>
        <p className="mt-1 text-muted">Langkah kecil yang kamu ambil, tercatat dari waktu ke waktu.</p>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-line bg-paper p-4">
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold">{c.value}</dd>
          </div>
        ))}
      </dl>

      <section className="rounded-2xl border border-line bg-paper p-5">
        <h2 className="text-xl font-semibold">Sebelum dan sesudah jeda</h2>
        {stats.calm_trend.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Belum ada data. Isi tingkat tenang sebelum dan sesudah sesi di <Link to="/session" className="font-medium text-sage-deep underline">Jeda layar</Link>.
          </p>
        ) : (
          <TrendChart points={stats.calm_trend} />
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Riwayat refleksi</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Belum ada sesi selesai.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((s) => (
              <li key={s.id} className="rounded-xl border border-line bg-paper px-4 py-3 text-sm">
                <span className="font-medium">{formatDate(s.started_at)}</span>
                <span className="text-muted">
                  {' '}· {s.planned_minutes} menit {s.completed ? '(selesai)' : '(diakhiri lebih awal)'}
                  {s.calm_before && s.calm_after ? ` · tenang ${s.calm_before} → ${s.calm_after}` : ''}
                </span>
                {s.reflection && <p className="mt-1">{s.reflection}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Diagram batang berpasangan sederhana (tanpa pustaka tambahan). Skala 1-5. */
function TrendChart({ points }) {
  const W = 560
  const H = 180
  const pad = { l: 24, r: 8, t: 8, b: 24 }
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
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#6d6a75">{v}</text>
          </g>
        ))}
        {points.map((p, i) => {
          const cx = pad.l + group * i + group / 2
          return (
            <g key={p.id}>
              <rect x={cx - bar - 1} y={y(p.calm_before)} width={bar} height={pad.t + innerH - y(p.calm_before)} rx="3" fill="#c9bfae" />
              <rect x={cx + 1} y={y(p.calm_after)} width={bar} height={pad.t + innerH - y(p.calm_after)} rx="3" fill="#44705a" />
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill="#6d6a75">{formatDate(p.started_at)}</text>
            </g>
          )
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#c9bfae' }} /> Sebelum</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#44705a' }} /> Sesudah</span>
      </div>
    </div>
  )
}
