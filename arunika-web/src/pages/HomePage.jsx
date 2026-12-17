import { Link } from 'react-router-dom'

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
  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Bagian utama di tengah tanpa kotak pembungkus besar */}
      <section className="mx-auto max-w-2xl pt-2 text-center sm:pt-4">
        <p className="inline-flex items-center rounded-full border border-sun/35 bg-sun/15 px-3.5 py-1 text-xs font-medium tracking-wide text-sun-deep">
          Awali Hari dengan Lebih Bermakna
        </p>

        <h1 className="mt-3 text-3xl leading-tight font-semibold text-ink sm:text-5xl">
          Temukan ruang untuk menarik napas
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          Layar yang menyala terus-menerus melelahkan. ARUNIKA membantumu menemukan tempat tenang di sekitar,
          bertemu orang lain dengan ritme yang ringan, dan menjeda layar dengan lebih bermakna.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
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
      </section>

      {/* Pratinjau bergaya ARUNIKA yang dapat diklik menuju /peta */}
      <section aria-label="Pratinjau peta zona tenang">
        <Link
          to="/peta"
          className="group relative block overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br from-[#FDE2CD]/85 via-[#FFF5D6]/85 to-[#DFF1E6]/85 shadow-[0_12px_34px_-14px_rgba(36,48,44,0.14)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -left-10 h-40 w-40 rounded-full bg-sun/30 blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 right-10 h-44 w-52 rounded-full bg-sage/35 blur-2xl" />

          <span className="absolute top-3 left-3 z-20 rounded-full border border-white/85 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-muted shadow-xs backdrop-blur-sm sm:top-4 sm:left-4">
            Contoh
          </span>

          <div className="relative z-10">
            <WideDawnMapPreview />

            {/* Kartu kecil contoh zona */}
            <div className="mx-3 mb-3 rounded-xl border border-white/85 bg-white/80 p-3 shadow-[0_6px_20px_-8px_rgba(36,48,44,0.12)] backdrop-blur-md transition-colors group-hover:bg-white/95 sm:absolute sm:right-4 sm:bottom-4 sm:m-0 sm:w-64 sm:p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sage-deep" aria-hidden="true" />
                  <p className="truncate text-sm font-semibold text-ink">Taman Pagi Teduh</p>
                </div>
                <span className="shrink-0 rounded-full bg-sage/25 px-2 py-0.5 text-[11px] font-medium text-sage-deep">
                  Tenang
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">Taman · Kebisingan rendah · Lengang</p>
              <p className="mt-2 text-xs font-medium text-sage-deep group-hover:underline">
                Buka peta zona →
              </p>
            </div>
          </div>
        </Link>
      </section>

      {/* 3 kartu langkah yang bisa diklik */}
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

function WideDawnMapPreview() {
  return (
    <svg
      viewBox="0 0 640 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-36 w-full sm:h-56"
    >
      {/* Matahari fajar & pendar lembut */}
      <circle cx="320" cy="108" r="66" className="fill-sun/20" />
      <circle cx="320" cy="108" r="44" className="fill-sun/35" />
      <path d="M284 114 A36 36 0 0 1 356 114 Z" className="fill-sun" />
      <g strokeWidth="3" strokeLinecap="round" className="stroke-sun">
        <line x1="320" y1="68" x2="320" y2="56" />
        <line x1="286" y1="82" x2="277" y2="73" />
        <line x1="354" y1="82" x2="363" y2="73" />
        <line x1="270" y1="104" x2="259" y2="100" />
        <line x1="370" y1="104" x2="381" y2="100" />
      </g>

      {/* Awan lembut & burung pagi */}
      <rect x="86" y="54" width="54" height="8" rx="4" className="fill-paper/90" />
      <rect x="492" y="46" width="46" height="7" rx="3.5" className="fill-paper/85" />
      <path d="M188 44 Q195 37 202 44 Q209 37 216 44" fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-sage-deep/55" />
      <path d="M432 38 Q438 32 444 38 Q450 32 456 38" fill="none" strokeWidth="1.8" strokeLinecap="round" className="stroke-sage-deep/50" />

      {/* Bukit & jalur setapak peta */}
      <path d="M0 132 Q130 88 260 118 T510 112 T640 126 L640 200 L0 200 Z" className="fill-sage/40" />
      <path d="M0 152 Q160 116 330 144 T640 140 L640 200 L0 200 Z" className="fill-sage-deep/30" />
      <path d="M40 184 Q180 148 310 162 T590 146" fill="none" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" className="stroke-cream/85" />

      {/* Beberapa titik zona tenang di lanskap fajar */}
      <g>
        <circle cx="145" cy="146" r="14" className="fill-sage-deep/20" />
        <circle cx="145" cy="146" r="6.5" className="fill-sage-deep stroke-paper" strokeWidth="2.2" />

        <circle cx="268" cy="128" r="13" className="fill-sun/30" />
        <circle cx="268" cy="128" r="6" className="fill-sun stroke-paper" strokeWidth="2.2" />

        <circle cx="395" cy="136" r="15" className="fill-sage-deep/20" />
        <circle cx="395" cy="136" r="7" className="fill-sage-deep stroke-paper" strokeWidth="2.2" />

        <circle cx="516" cy="118" r="12" className="fill-clay/25" />
        <circle cx="516" cy="118" r="5.5" className="fill-clay stroke-paper" strokeWidth="2" />
      </g>
    </svg>
  )
}
