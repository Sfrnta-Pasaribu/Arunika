# arunika-web

Frontend ARUNIKA: React 19, Vite, Tailwind CSS 4, React Router, Leaflet.

## Menjalankan

Syarat: Node.js 20+ dan backend Laravel `arunika` berjalan di `http://127.0.0.1:8000`.

```bash
npm install
npm run dev        # http://localhost:5173
```

Saat development, semua request `/api` diteruskan ke Laravel lewat proxy Vite (lihat `vite.config.js`), jadi tidak perlu mengatur CORS.

Build produksi:

```bash
npm run build      # hasil di dist/
```

Saat deploy, salin `.env.example` menjadi `.env` lalu isi `VITE_API_URL` dengan URL API produksi (contoh `https://api.contohmu.com/api`). Pada kasus ini CORS di Laravel perlu mengizinkan domain frontend.

## Struktur

```
src/
├── main.jsx, App.jsx          ← entry dan rute
├── index.css                  ← tema Tailwind (warna, font, animasi napas)
├── lib/
│   ├── api.js                 ← fetch + token Bearer + penanganan error Laravel
│   └── format.js              ← format tanggal, label, warna penanda peta
├── context/AuthContext.jsx    ← login, daftar, keluar, pengguna aktif
├── components/
│   ├── Layout.jsx             ← header, navigasi, footer
│   ├── RequireAuth.jsx        ← pelindung halaman yang butuh login
│   ├── ZoneMap.jsx            ← peta Leaflet, penanda berwarna menurut kebisingan
│   ├── ComfortBars.jsx        ← bar kebisingan, keramaian, pencahayaan
│   ├── ReportForm.jsx         ← form laporan kenyamanan (slider 1-5)
│   └── MeetupCard.jsx         ← kartu sesi kumpul + tombol gabung/keluar
└── pages/
    ├── MapPage.jsx            ← peta + filter + daftar zona + "zona di sekitarku"
    ├── ZonePage.jsx           ← detail zona, laporan, meetup, check-in
    ├── MeetupsPage.jsx        ← daftar sesi, filter energi, form buat sesi
    ├── SessionPage.jsx        ← check-in aktif, unplug timer, refleksi
    ├── ProgressPage.jsx       ← statistik, grafik sebelum/sesudah, riwayat
    └── AuthPage.jsx           ← masuk dan daftar
```

## Pemetaan fitur ke endpoint

| Fitur | Endpoint backend |
|---|---|
| Peta dan filter zona | `GET /quiet-zones` |
| Detail zona | `GET /quiet-zones/{id}` |
| Kirim laporan | `POST /quiet-zones/{id}/reports` |
| Daftar, buat, gabung, keluar sesi | `/meetups`, `/meetups/{id}/join`, `/meetups/{id}/leave`, `/me/meetups` |
| Check-in dan check-out | `POST /check-ins`, `PATCH /check-ins/{id}/checkout` |
| Timer dan refleksi | `POST /unplug-sessions`, `PATCH /unplug-sessions/{id}/finish` |
| Perkembangan | `GET /me/stats`, `GET /unplug-sessions` |

## Catatan

- Hitung mundur dihitung dari `started_at + planned_minutes`, sehingga tetap akurat walau halaman dimuat ulang atau ditutup.
- Waktu dikirim dan diterima dalam UTC (ISO). Biarkan `APP_TIMEZONE=UTC` di `.env` Laravel, tampilan otomatis memakai zona waktu peramban.
- Pusat peta bawaan ada di `DEFAULT_CENTER` pada `src/pages/MapPage.jsx`. Ganti sesuai kota demo.
- Penanda peta berupa lingkaran berwarna (hijau tenang, kuning sedang, terakota bising, abu belum ada data), jadi tidak butuh ikon gambar Leaflet.
- Daftar meetup dan riwayat memakai halaman pertama (20 data) dari API. Tambahkan paginasi bila data bertambah banyak.
