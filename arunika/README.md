# ARUNIKA — File Backend Laravel

Folder ini berisi file yang ditaruh ke dalam instalasi Laravel 11/12 yang baru. Strukturnya meniru struktur Laravel, jadi cukup disalin ke root proyek.

## Pemasangan

```bash
composer create-project laravel/laravel arunika-api
cd arunika-api
php artisan install:api          # memasang Sanctum dan membuat routes/api.php
```

1. Salin isi folder ini ke `arunika-api/`. Timpa `routes/api.php` dan `app/Models/User.php`.
2. Atur `.env`:
   ```
   DB_CONNECTION=mysql
   DB_DATABASE=arunika
   DB_USERNAME=root
   DB_PASSWORD=
   ```
3. Jalankan:
   ```bash
   php artisan migrate
   php artisan db:seed --class=ArunikaSeeder
   php artisan serve            # http://127.0.0.1:8000/api
   ```
4. CORS untuk React (Vite biasanya `http://localhost:5173`):
   ```bash
   php artisan config:publish cors
   ```
   Lalu di `config/cors.php` isi `'allowed_origins' => ['http://localhost:5173']`.

Akun demo setelah seeding: `demo@arunika.test` / `password123`.

## Autentikasi

Token Bearer (Sanctum). Kirim header `Authorization: Bearer <token>` dan `Accept: application/json`.

## Endpoint

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | /api/register | - | name, email, password → user + token |
| POST | /api/login | - | email, password → user + token |
| GET | /api/me | ✔ | profil |
| POST | /api/logout | ✔ | cabut token |
| GET | /api/quiet-zones | - | filter: `lat,lng,radius_km,category,q,max_noise,max_crowd` |
| GET | /api/quiet-zones/{id} | - | detail + rata-rata kenyamanan + meetup mendatang |
| POST | /api/quiet-zones | ✔ | usulkan zona baru |
| GET | /api/quiet-zones/{id}/reports | - | daftar laporan kenyamanan |
| POST | /api/quiet-zones/{id}/reports | ✔ | `noise_level, crowd_level, lighting_level` (1-5), `note` |
| GET | /api/meetups | - | filter: `quiet_zone_id, energy_level, activity_type` |
| GET | /api/meetups/{id} | - | detail + peserta |
| POST | /api/meetups | ✔ | buat sesi (kuota 2-12) |
| POST | /api/meetups/{id}/join | ✔ | bergabung |
| DELETE | /api/meetups/{id}/leave | ✔ | keluar |
| DELETE | /api/meetups/{id} | ✔ | batalkan (host) |
| GET | /api/me/meetups | ✔ | sesi yang kuikuti |
| POST | /api/check-ins | ✔ | `quiet_zone_id`, opsional `meetup_id` |
| PATCH | /api/check-ins/{id}/checkout | ✔ | check-out |
| GET | /api/check-ins | ✔ | riwayat |
| POST | /api/unplug-sessions | ✔ | mulai timer: `planned_minutes`, `check_in_id?`, `calm_before?` |
| PATCH | /api/unplug-sessions/{id}/finish | ✔ | `completed`, `calm_after?`, `reflection?` |
| GET | /api/unplug-sessions | ✔ | riwayat |
| GET | /api/me/stats | ✔ | total sesi, menit, kenaikan rasa tenang, tren |

## Arti skala kenyamanan (1-5)

- `noise_level`: 1 sangat sepi, 5 bising
- `crowd_level`: 1 lengang, 5 padat
- `lighting_level`: 1 redup, 5 terang

## Catatan teknis

- Pencarian radius memakai rumus haversine di SQL (MySQL), dan filter `max_noise`/`max_crowd` memakai `HAVING` pada rata-rata laporan, sehingga zona tanpa laporan tidak ikut terfilter.
- Statistik memakai `TIMESTAMPDIFF`, khusus MySQL/MariaDB.
- Check-in belum memverifikasi jarak GPS. Jika ingin, tambahkan validasi jarak antara posisi pengguna dan zona di `CheckInController@store`.
