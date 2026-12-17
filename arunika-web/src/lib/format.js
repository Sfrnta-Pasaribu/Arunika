const dateTime = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

const dateOnly = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })

export const formatDateTime = (iso) => (iso ? dateTime.format(new Date(iso)) : '')
export const formatDate = (iso) => (iso ? dateOnly.format(new Date(iso)) : '')

export const CATEGORY_LABEL = { park: 'Taman', library: 'Perpustakaan', cafe: 'Kafe', other: 'Lainnya' }
export const ENERGY_LABEL = { low: 'Energi rendah', medium: 'Energi sedang' }

// Skala laporan 1-5, dari yang paling nyaman ke yang kurang nyaman untuk pemulihan.
export const COMFORT_SCALE = {
  noise_level: { label: 'Kebisingan', low: 'Sangat sepi', high: 'Bising' },
  crowd_level: { label: 'Keramaian', low: 'Lengang', high: 'Padat' },
  lighting_level: { label: 'Pencahayaan', low: 'Redup', high: 'Terang' },
}

/** Warna penanda peta berdasarkan rata-rata kebisingan. */
export function noiseColor(avg) {
  if (avg === null || avg === undefined) return '#9a97a3'
  if (avg <= 2.2) return '#2F5D50'
  if (avg <= 3.4) return '#F4A259'
  return '#C8664A'
}

export const toNumber = (v) => (v === null || v === undefined ? null : Number(v))
