import { useEffect, useState } from 'react'

function initials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || '?'
  )
}

/** Foto profil bulat; jika belum ada foto (atau gagal dimuat) tampil inisial nama. */
export default function Avatar({ name, url, className = 'h-16 w-16 text-2xl' }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [url])

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={`Foto profil ${name ?? ''}`.trim()}
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sun to-clay font-display font-semibold text-ink ${className}`}
    >
      {initials(name)}
    </span>
  )
}
