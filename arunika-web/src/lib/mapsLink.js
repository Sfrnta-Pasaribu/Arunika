/**
 * Membaca nama tempat dan koordinat dari tautan lengkap Google Maps
 * (alamat di bilah peramban, bukan tautan pendek maps.app.goo.gl).
 */
export function parseMapsLink(raw) {
  const url = (raw || '').trim()
  if (!url) return { error: 'Tempel tautan Google Maps dulu.' }
  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(url)) {
    return { error: 'Tautan pendek tidak bisa dibaca. Buka tautannya, lalu salin alamat lengkap dari bilah alamat peramban.' }
  }
  if (!/^https?:\/\//i.test(url) || !/google\./i.test(url)) return { error: 'Itu bukan tautan Google Maps.' }

  const place = url.match(/\/maps\/place\/([^/@?]+)/i)
  if (!place) return { error: 'Pilih satu tempat di Google Maps sampai alamatnya berbentuk .../maps/place/NAMA/...' }

  let name = place[1].replace(/\+/g, ' ')
  try {
    name = decodeURIComponent(name)
  } catch {
    /* biarkan apa adanya */
  }
  name = name.trim()

  const pin = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (!pin) return { error: 'Koordinat tidak ditemukan di tautan.' }

  const latitude = Number(pin[1])
  const longitude = Number(pin[2])
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return { error: 'Koordinat tidak valid.' }

  return { name: name.slice(0, 120), latitude, longitude, category: guessCategory(name) }
}

export function guessCategory(name) {
  const n = name.toLowerCase()
  const has = (words) => words.some((w) => n.includes(w))
  if (has(['perpustakaan', 'library', 'taman baca', 'pustaka'])) return 'library'
  if (has(['kafe', 'cafe', 'café', 'coffee', 'kopi'])) return 'cafe'
  if (has(['taman', 'park', 'hutan kota', 'lapangan', 'kebun'])) return 'park'
  return 'other'
}
