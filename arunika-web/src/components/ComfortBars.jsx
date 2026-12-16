import { COMFORT_SCALE, toNumber } from '../lib/format'

/**
 * Menampilkan tingkat kenyamanan sensorik (skala 1-5).
 * Props: noise, crowd, lighting (rata-rata, boleh null jika belum ada laporan).
 */
export default function ComfortBars({ noise, crowd, lighting }) {
  const rows = [
    { key: 'noise_level', value: toNumber(noise) },
    { key: 'crowd_level', value: toNumber(crowd) },
    { key: 'lighting_level', value: toNumber(lighting) },
  ]

  return (
    <dl className="space-y-3">
      {rows.map(({ key, value }) => {
        const scale = COMFORT_SCALE[key]
        const pct = value === null ? 0 : (value / 5) * 100
        return (
          <div key={key}>
            <div className="flex items-baseline justify-between text-sm">
              <dt className="font-medium">{scale.label}</dt>
              <dd className="text-muted">{value === null ? 'Belum ada laporan' : `${value.toFixed(1)} / 5`}</dd>
            </div>
            <div
              className="mt-1 h-2 overflow-hidden rounded-full bg-mist"
              role="img"
              aria-label={value === null ? `${scale.label}: belum ada laporan` : `${scale.label}: ${value.toFixed(1)} dari 5`}
            >
              <div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-0.5 flex justify-between text-xs text-muted">
              <span>{scale.low}</span>
              <span>{scale.high}</span>
            </div>
          </div>
        )
      })}
    </dl>
  )
}
