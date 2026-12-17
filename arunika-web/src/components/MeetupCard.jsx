import { Link } from 'react-router-dom'
import { ENERGY_LABEL, formatDateTime } from '../lib/format'

/**
 * Kartu sesi kumpul santai.
 * Props: meetup, canAct (sudah login), isHost, joined, busy,
 *        onJoin, onLeave, onCancel, onCheckIn
 */
export default function MeetupCard({ meetup, joined, canAct, busy, isHost, onJoin, onLeave, onCancel, onCheckIn }) {
  const capacity = Math.max(1, Number(meetup.capacity) || 1)
  const participantsCount = Math.max(0, Number(meetup.participants_count) || 0)
  const full = participantsCount >= capacity
  const pct = Math.min(100, Math.round((participantsCount / capacity) * 100))

  const zone = meetup.zone
  const zoneId = zone?.id ?? meetup.quiet_zone_id

  const primary =
    'cursor-pointer rounded-full bg-sage-deep px-4 py-1.5 text-sm font-medium text-white shadow-xs transition-all duration-200 hover:bg-sage-deep/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50'
  const secondary =
    'cursor-pointer rounded-full border border-line bg-paper px-4 py-1.5 text-sm font-medium text-ink transition-all duration-200 hover:border-sage/50 hover:bg-line/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60'

  return (
    <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-line bg-paper p-4 shadow-[0_2px_10px_-4px_rgba(43,38,35,0.05)] transition-all duration-200 hover:border-sage/60 hover:shadow-sm">
      <div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-sage/20 px-2.5 py-0.5 font-medium text-sage-deep">
            {ENERGY_LABEL[meetup.energy_level] || meetup.energy_level}
          </span>
          <span className="rounded-full bg-mist px-2.5 py-0.5 text-muted">{meetup.activity_type}</span>
          {isHost && <span className="rounded-full bg-sun/30 px-2.5 py-0.5 font-medium text-sun-deep">Kamu host</span>}
        </div>

        <h3 className="mt-2.5 text-lg leading-snug font-semibold break-words">{meetup.title}</h3>
        {meetup.description && <p className="mt-1 text-sm leading-relaxed text-muted break-words">{meetup.description}</p>}

        <dl className="mt-3.5 space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <dt className="flex shrink-0 items-center gap-1.5 pt-0.5 text-muted">
              <ClockIcon />
              <span className="sr-only">Waktu</span>
            </dt>
            <dd className="min-w-0 text-ink">{formatDateTime(meetup.starts_at)}</dd>
          </div>

          {zone && (
            <div className="flex items-start gap-2">
              <dt className="flex shrink-0 items-center gap-1.5 pt-0.5 text-muted">
                <PinIcon />
                <span className="sr-only">Lokasi</span>
              </dt>
              <dd className="min-w-0 break-words">
                <Link to={`/zones/${zoneId}`} className="underline decoration-sun underline-offset-2 hover:text-sage-deep">
                  {zone.name}
                </Link>
              </dd>
            </div>
          )}

          {meetup.host && (
            <div className="flex items-start gap-2">
              <dt className="flex shrink-0 items-center gap-1.5 pt-0.5 text-muted">
                <HostIcon />
                <span className="sr-only">Host</span>
              </dt>
              <dd className="min-w-0 text-ink/90 break-words">Host: {meetup.host.name}</dd>
            </div>
          )}

          <div className="pt-0.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <dt className="flex items-center gap-1.5 font-medium text-muted">
                <UsersIcon />
                <span>Peserta</span>
              </dt>
              <dd className="font-medium tabular-nums text-ink">
                {participantsCount} / {capacity}
                {full && <span className="ml-1.5 text-clay">· Penuh</span>}
              </dd>
            </div>
            <div
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-mist"
              role="progressbar"
              aria-label="Jumlah peserta"
              aria-valuenow={participantsCount}
              aria-valuemin={0}
              aria-valuemax={capacity}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${full ? 'bg-clay' : 'bg-sage-deep'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/60 pt-3">
        {!canAct ? (
          <Link to="/login" className="text-sm font-medium text-sage-deep underline underline-offset-2 hover:text-sage-deep/80">
            Masuk untuk bergabung
          </Link>
        ) : isHost ? (
          <>
            <button type="button" disabled={busy} onClick={() => onCheckIn?.(meetup)} className={primary}>
              Check-in ke sesi ini
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCancel?.(meetup)}
              className="cursor-pointer px-2 py-1.5 text-sm font-medium text-clay underline underline-offset-2 hover:text-clay/80 disabled:cursor-not-allowed disabled:opacity-60"
            >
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

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 text-sage-deep" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8V8l2.2 1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 text-sage-deep" aria-hidden="true">
      <path d="M8 14s4.5-4 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 10 8 14 8 14Z" strokeLinejoin="round" />
      <circle cx="8" cy="6.5" r="1.5" />
    </svg>
  )
}

function HostIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 text-sage-deep" aria-hidden="true">
      <circle cx="8" cy="5.2" r="2.4" />
      <path d="M3.5 13.2a4.5 4.5 0 0 1 9 0" strokeLinecap="round" />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 text-sage-deep" aria-hidden="true">
      <circle cx="6" cy="5.5" r="2.1" />
      <path d="M2.2 13a3.8 3.8 0 0 1 7.6 0" strokeLinecap="round" />
      <circle cx="11.2" cy="6.2" r="1.6" />
      <path d="M11 9.6a3.2 3.2 0 0 1 2.8 3.1" strokeLinecap="round" />
    </svg>
  )
}
