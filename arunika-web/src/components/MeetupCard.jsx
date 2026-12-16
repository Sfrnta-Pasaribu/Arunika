import { Link } from 'react-router-dom'
import { ENERGY_LABEL, formatDateTime } from '../lib/format'

/**
 * Kartu sesi kumpul santai.
 * Props: meetup, canAct (sudah login), isHost, joined, busy,
 *        onJoin, onLeave, onCancel, onCheckIn
 */
export default function MeetupCard({ meetup, joined, canAct, busy, isHost, onJoin, onLeave, onCancel, onCheckIn }) {
  const full = meetup.participants_count >= meetup.capacity
  const zone = meetup.zone
  const zoneId = zone?.id ?? meetup.quiet_zone_id

  const primary = 'rounded-full bg-sage-deep px-4 py-1.5 text-sm font-medium text-white hover:bg-sage-deep/90 disabled:opacity-50'
  const secondary = 'rounded-full border border-line px-4 py-1.5 text-sm font-medium hover:bg-line/60 disabled:opacity-60'

  return (
    <article className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-sage/20 px-2 py-0.5 font-medium text-sage-deep">
          {ENERGY_LABEL[meetup.energy_level] || meetup.energy_level}
        </span>
        <span className="rounded-full bg-mist px-2 py-0.5 text-muted">{meetup.activity_type}</span>
        {isHost && <span className="rounded-full bg-sun/30 px-2 py-0.5 font-medium text-sun-deep">Kamu host</span>}
      </div>

      <h3 className="mt-2 text-lg font-semibold leading-snug">{meetup.title}</h3>
      {meetup.description && <p className="mt-1 text-sm text-muted">{meetup.description}</p>}

      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="w-16 text-muted">Waktu</dt>
          <dd>{formatDateTime(meetup.starts_at)}</dd>
        </div>
        {zone && (
          <div className="flex gap-2">
            <dt className="w-16 text-muted">Lokasi</dt>
            <dd>
              <Link to={`/zones/${zoneId}`} className="underline decoration-sun underline-offset-2">
                {zone.name}
              </Link>
            </dd>
          </div>
        )}
        {meetup.host && (
          <div className="flex gap-2">
            <dt className="w-16 text-muted">Host</dt>
            <dd>{meetup.host.name}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="w-16 text-muted">Peserta</dt>
          <dd>
            {meetup.participants_count} / {meetup.capacity}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!canAct ? (
          <Link to="/login" className="text-sm font-medium text-sage-deep underline">
            Masuk untuk bergabung
          </Link>
        ) : isHost ? (
          <>
            <button type="button" disabled={busy} onClick={() => onCheckIn?.(meetup)} className={primary}>
              Check-in ke sesi ini
            </button>
            <button type="button" disabled={busy} onClick={() => onCancel?.(meetup)} className="px-2 py-1.5 text-sm font-medium text-clay underline disabled:opacity-60">
              Batalkan sesi
            </button>
          </>
        ) : joined ? (
          <>
            <button type="button" disabled={busy} onClick={() => onCheckIn?.(meetup)} className={primary}>
              Check-in ke sesi ini
            </button>
            <button type="button" disabled={busy} onClick={() => onLeave?.(meetup)} className={secondary}>
              Keluar dari sesi
            </button>
          </>
        ) : (
          <button type="button" disabled={busy || full} onClick={() => onJoin?.(meetup)} className={primary}>
            {full ? 'Kuota penuh' : 'Gabung'}
          </button>
        )}
      </div>
    </article>
  )
}
