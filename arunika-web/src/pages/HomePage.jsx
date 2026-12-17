import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import berandaImg from '../assets/beranda.jpg'
import { api } from '../lib/api'

const STEPS = [
  {
    n: '1',
    to: '/peta',
    title: 'Temukan zona tenang',
    text: 'Peta menampilkan tingkat kebisingan, keramaian, dan pencahayaan dari laporan pengguna.',
    badgeClass: 'bg-sun/30 text-sun-deep ring-1 ring-sun/45',
  },
  {
    n: '2',
    to: '/meetups',
    title: 'Berkumpul tanpa tekanan',
    text: 'Gabung sesi kecil berenergi rendah: baca hening, jalan pagi, atau menggambar bersama.',
    badgeClass: 'bg-clay/20 text-clay ring-1 ring-clay/35',
  },
  {
    n: '3',
    to: '/session',
    title: 'Jeda dari layar',
    text: 'Check-in, nyalakan unplug timer, lalu tulis refleksi untuk melihat rasa tenangmu berkembang.',
    badgeClass: 'bg-sage/35 text-sage-deep ring-1 ring-sage/50',
  },
]

export default function HomePage() {
  const [zonesCount, setZonesCount] = useState(null)
  const [meetupsCount, setMeetupsCount] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([api('/quiet-zones'), api('/meetups')]).then(([zonesRes, meetupsRes]) => {
      if (cancelled) return
      if (zonesRes.status === 'fulfilled' && Array.isArray(zonesRes.value)) {
        setZonesCount(zonesRes.value.length)
      }
      if (meetupsRes.status === 'fulfilled' && meetupsRes.value) {
        const total =
          typeof meetupsRes.value.total === 'number'
            ? meetupsRes.value.total
            : Array.isArray(meetupsRes.value.data)
              ? meetupsRes.value.data.length
              : null
        setMeetupsCount(total)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Bagian utama dua kolom di layar lebar, satu kolom di HP */}
      <section className="grid items-center gap-6 md:grid-cols-2 lg:gap-10">
        {/* Kolom kiri: slogan, judul, deskripsi, tombol, dan jumlah zona/sesi */}
        <div className="min-w-0">
          <p className="inline-flex items-center rounded-full border border-sun/35 bg-sun/15 px-3.5 py-1 text-xs font-medium tracking-wide text-sun-deep">
            Awali Hari dengan Lebih Bermakna
          </p>

          <h1 className="mt-3 text-3xl leading-tight font-semibold text-ink sm:text-4xl lg:text-[2.65rem]">
            Temukan ruang untuk menarik napas
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Layar yang menyala terus-menerus melelahkan. ARUNIKA membantumu menemukan tempat tenang di sekitar,
            bertemu orang lain dengan ritme yang ringan, dan menjeda layar dengan lebih bermakna.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              to="/peta"
              className="inline-flex items-center justify-center rounded-full bg-sage-deep px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all duration-200 hover:bg-sage-deep/90 active:scale-[0.98] sm:px-6"
            >
              Jelajahi peta
            </Link>
            <Link
              to="/session"
              className="inline-flex items-center justify-center rounded-full bg-sun px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-ink shadow-xs transition-all duration-200 hover:bg-sun/85 active:scale-[0.98] sm:px-6"
            >
              Mulai jeda layar
            </Link>
          </div>

          {(zonesCount !== null || meetupsCount !== null) && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              {zonesCount !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sage-deep" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-ink">{zonesCount}</strong> zona tenang terdaftar
                  </span>
                </span>
              )}
              {meetupsCount !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sun" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-ink">{meetupsCount}</strong> sesi pertemuan mendatang
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Kolom kanan: gambar beranda.jpg bersudut bulat + kartu kecil berlabel Contoh */}
        <div className="min-w-0">
          <Link
            to="/peta"
            className="group relative block overflow-hidden rounded-2xl border border-white/80 bg-paper shadow-[0_12px_34px_-14px_rgba(36,48,44,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <img
              src={berandaImg}
              alt="Ilustrasi taman tenang saat fajar dengan jalan setapak, pepohonan, dan orang berjalan santai"
              className="aspect-[4/3] w-full object-cover"
            />

            <div className="absolute right-3 bottom-3 left-3 rounded-xl border border-white/85 bg-white/85 p-2.5 shadow-[0_6px_20px_-8px_rgba(36,48,44,0.14)] backdrop-blur-md transition-colors group-hover:bg-white/95 sm:left-auto sm:w-60 sm:p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sage-deep" aria-hidden="true" />
                  <p className="truncate text-sm font-semibold text-ink">Taman Pagi Teduh</p>
                </div>
                <span className="shrink-0 rounded-full bg-sun/20 px-2 py-0.5 text-[10px] font-medium text-sun-deep">
                  Contoh
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-sage-deep group-hover:underline">
                Jelajahi zona di peta →
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* 3 kartu langkah yang bisa diklik dan catatan SDG 3 */}
      <section aria-label="Cara kerja ARUNIKA" className="space-y-4">
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n}>
              <Link
                to={s.to}
                className="group flex h-full items-start gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-[0_6px_20px_-8px_rgba(36,48,44,0.08)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-md"
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${s.badgeClass}`}
                  aria-hidden="true"
                >
                  {s.n}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm leading-snug font-semibold text-ink group-hover:text-sage-deep">
                      {s.title}
                    </p>
                    <span aria-hidden="true" className="text-xs text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-sage-deep">
                      →
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.text}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <p className="text-center text-xs leading-relaxed text-muted">
          Mendukung SDG 3: Kehidupan Sehat dan Sejahtera, dengan fokus kesehatan mental dan digital wellbeing.
        </p>
      </section>
    </div>
  )
}
