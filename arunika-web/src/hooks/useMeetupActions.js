import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

/**
 * Aksi pada sesi kumpul yang dipakai di beberapa halaman:
 * gabung, keluar, batalkan (host), dan check-in untuk sesi.
 * `onChanged` dipanggil setelah aksi berhasil untuk memuat ulang data.
 */
export default function useMeetupActions(onChanged) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = useCallback(async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }, [])

  const join = (m) =>
    run(async () => {
      await api(`/meetups/${m.id}/join`, { method: 'POST' })
      await onChanged?.()
    })

  const leave = (m) =>
    run(async () => {
      await api(`/meetups/${m.id}/leave`, { method: 'DELETE' })
      await onChanged?.()
    })

  const cancel = (m) => {
    if (!window.confirm('Batalkan sesi ini? Peserta tidak akan bisa bergabung lagi.')) return Promise.resolve()
    return run(async () => {
      await api(`/meetups/${m.id}`, { method: 'DELETE' })
      await onChanged?.()
    })
  }

  const checkIn = (m) =>
    run(async () => {
      await api('/check-ins', { method: 'POST', body: { quiet_zone_id: m.quiet_zone_id, meetup_id: m.id } })
      navigate('/session')
    })

  return { busy, error, join, leave, cancel, checkIn }
}
