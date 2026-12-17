<?php

namespace Database\Seeders;

use App\Models\ComfortReport;
use App\Models\Meetup;
use App\Models\QuietZone;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Data contoh untuk demo (Jakarta Pusat). Koordinat perkiraan, sesuaikan dengan kotamu.
 * Jalankan: php artisan db:seed --class=ArunikaSeeder
 * Akun demo: demo@arunika.test / password123. Akun admin: admin@arunika.test / admin12345.
 */
class ArunikaSeeder extends Seeder
{
    public function run(): void
    {
        $demo = User::firstOrCreate(
            ['email' => 'user@arunika.test'],
            ['name' => 'User Arunika', 'password' => 'password123']
        );

        // Akun admin untuk menyetujui usulan zona. Ganti kata sandinya sebelum dipakai di luar demo.
        $admin = User::firstOrCreate(
            ['email' => 'admin@arunika.test'],
            ['name' => 'Admin Arunika', 'password' => 'admin123']
        );
        if (! $admin->is_admin) {
            $admin->is_admin = true;
            $admin->save();
        }

        $zones = [
            ['Taman Suropati', 'park', 'Menteng, Jakarta Pusat', -6.1995, 106.8330, 'Taman rindang dengan banyak bangku teduh.', [2, 2, 4]],
            ['Taman Menteng', 'park', 'Menteng, Jakarta Pusat', -6.1966, 106.8316, 'Luas, cocok untuk jalan pagi santai.', [2, 3, 5]],
            ['Perpustakaan Nasional', 'library', 'Medan Merdeka Selatan, Jakarta Pusat', -6.1809, 106.8281, 'Ruang baca sunyi di beberapa lantai.', [1, 2, 3]],
        ];

        foreach ($zones as [$name, $cat, $addr, $lat, $lng, $desc, [$noise, $crowd, $light]]) {
            $zone = QuietZone::firstOrCreate(
                ['name' => $name],
                ['category' => $cat, 'address' => $addr, 'latitude' => $lat, 'longitude' => $lng,
                 'description' => $desc, 'created_by' => $demo->id]
            );

            if (! $zone->comfortReports()->exists()) {
                ComfortReport::create([
                    'quiet_zone_id' => $zone->id, 'user_id' => $demo->id,
                    'noise_level' => $noise, 'crowd_level' => $crowd, 'lighting_level' => $light,
                    'note' => 'Data contoh untuk demo.',
                ]);
            }
        }

        $suropati = QuietZone::where('name', 'Taman Suropati')->first();

        if (! Meetup::where('host_id', $demo->id)->exists()) {
            $meetup = Meetup::create([
                'quiet_zone_id' => $suropati->id,
                'host_id' => $demo->id,
                'title' => 'Jalan pagi santai tanpa gawai',
                'description' => 'Berjalan pelan mengelilingi taman, tanpa kewajiban mengobrol.',
                'activity_type' => 'jalan pagi',
                'energy_level' => 'low',
                'starts_at' => now()->addDays(2)->setTime(6, 30),
                'ends_at' => now()->addDays(2)->setTime(7, 30),
                'capacity' => 6,
            ]);
            $meetup->participants()->attach($demo->id);
        }
    }
}