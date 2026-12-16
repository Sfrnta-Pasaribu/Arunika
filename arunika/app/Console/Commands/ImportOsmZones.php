<?php

namespace App\Console\Commands;

use App\Models\ComfortReport;
use App\Models\QuietZone;
use App\Models\User;
use App\Support\OsmZoneParser;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class ImportOsmZones extends Command
{
    protected $signature = 'arunika:import-osm
        {--lat=-6.1995 : Lintang pusat pencarian}
        {--lng=106.833 : Bujur pusat pencarian}
        {--radius=6000 : Radius pencarian (meter)}
        {--parks=12 : Maksimal jumlah taman}
        {--libraries=8 : Maksimal jumlah perpustakaan}
        {--cafes=4 : Maksimal jumlah kafe}
        {--demo-reports : Tambahkan satu laporan "data demo" per zona baru}
        {--remove-sample : Hapus zona fiktif "Kafe Baca Contoh" dari seeder lama}
        {--endpoint=https://overpass-api.de/api/interpreter : Alamat Overpass API}
        {--dry-run : Tampilkan hasil saja tanpa menyimpan}';

    protected $description = 'Impor taman, perpustakaan, dan kafe dari OpenStreetMap sebagai zona tenang';

    public function handle(): int
    {
        $lat = (float) $this->option('lat');
        $lng = (float) $this->option('lng');
        $radius = (int) $this->option('radius');

        if ($radius < 500 || $radius > 30000) {
            $this->error('Radius harus antara 500 dan 30000 meter.');

            return self::FAILURE;
        }

        if ($this->option('remove-sample') && ! $this->option('dry-run')) {
            $removed = QuietZone::where('name', 'Kafe Baca Contoh')->delete();
            $this->info($removed ? 'Zona fiktif "Kafe Baca Contoh" dihapus.' : 'Zona fiktif tidak ditemukan (sudah bersih).');
        }

        $query = sprintf(
            '[out:json][timeout:60];(nwr["leisure"="park"]["name"](around:%1$d,%2$F,%3$F);nwr["amenity"="library"]["name"](around:%1$d,%2$F,%3$F);nwr["amenity"="cafe"]["name"](around:%1$d,%2$F,%3$F););out body center;',
            $radius, $lat, $lng
        );

        $this->info("Mengambil data OpenStreetMap di sekitar ($lat, $lng) radius {$radius} m ...");

        try {
            $response = Http::asForm()
                ->timeout(120)
                ->withHeaders(['User-Agent' => 'ARUNIKA-competition-app/1.0 (educational project)'])
                ->retry(2, 3000, throw: false)
                ->post($this->option('endpoint'), ['data' => $query]);
        } catch (\Throwable $e) {
            $this->error('Gagal menghubungi Overpass API: '.$e->getMessage());
            $this->line('Periksa koneksi internet, atau coba alamat lain: --endpoint=https://overpass.kumi.systems/api/interpreter');

            return self::FAILURE;
        }

        if (! $response->successful()) {
            $this->error('Overpass API menolak permintaan (HTTP '.$response->status().').');
            $this->line('Server publik kadang sibuk. Tunggu semenit lalu ulangi, atau coba: --endpoint=https://overpass.kumi.systems/api/interpreter');

            return self::FAILURE;
        }

        $payload = $response->json();
        $elements = is_array($payload) ? ($payload['elements'] ?? []) : [];
        $this->line('Objek diterima dari server: '.count($elements));

        if (empty($elements)) {
            // Overpass sering menjawab "berhasil" tetapi kosong saat kewalahan, dengan alasan di kolom remark.
            $this->warn(is_array($payload) && ! empty($payload['remark'])
                ? 'Pesan dari server: '.$payload['remark']
                : 'Respons server (HTTP '.$response->status().'): '.mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($response->body()))), 0, 400));
            $this->line('Coba ulang dengan radius lebih kecil (--radius=3000), atau pakai --endpoint lain.');

            return self::FAILURE;
        }

        $zones = OsmZoneParser::parse($elements, [
            'park' => (int) $this->option('parks'),
            'library' => (int) $this->option('libraries'),
            'cafe' => (int) $this->option('cafes'),
        ]);

        // lewati yang namanya sudah ada di database
        $existing = QuietZone::pluck('name')->map(fn ($n) => mb_strtolower($n))->all();
        $zones = array_values(array_filter($zones, fn ($z) => ! in_array(mb_strtolower($z['name']), $existing, true)));

        if (empty($zones)) {
            $this->warn('Tidak ada zona baru. Coba perbesar --radius atau geser titik pusat.');

            return self::SUCCESS;
        }

        $this->table(
            ['Nama', 'Jenis', 'Alamat', 'Lat', 'Lng'],
            array_map(fn ($z) => [$z['name'], $z['category'], $z['address'] ?? '-', $z['latitude'], $z['longitude']], $zones)
        );

        if ($this->option('dry-run')) {
            $this->info(count($zones).' zona ditemukan (dry-run, tidak disimpan).');

            return self::SUCCESS;
        }

        $demoUser = $this->option('demo-reports')
            ? User::firstOrCreate(['email' => 'demo@arunika.test'], ['name' => 'Demo Arunika', 'password' => 'password123'])
            : null;

        foreach ($zones as $z) {
            $zone = QuietZone::create([
                'name' => $z['name'],
                'category' => $z['category'],
                'address' => $z['address'],
                'latitude' => $z['latitude'],
                'longitude' => $z['longitude'],
                'description' => $z['description'],
            ]);

            if ($demoUser) {
                [$noise, $crowd, $light] = $this->demoLevels($z['category'], $z['name']);
                ComfortReport::create([
                    'quiet_zone_id' => $zone->id,
                    'user_id' => $demoUser->id,
                    'noise_level' => $noise,
                    'crowd_level' => $crowd,
                    'lighting_level' => $light,
                    'note' => 'Data demo (estimasi awal), bukan laporan pengguna.',
                ]);
            }
        }

        $this->info(count($zones).' zona berhasil disimpan.'.($demoUser ? ' Setiap zona diberi satu laporan "data demo".' : ''));

        return self::SUCCESS;
    }

    /** Estimasi awal per jenis tempat, dengan variasi kecil yang tetap (berdasarkan nama) agar tidak seragam. */
    private function demoLevels(string $category, string $name): array
    {
        $base = ['park' => [2, 2, 4], 'library' => [1, 2, 3], 'cafe' => [3, 3, 2]][$category];
        $levels = [];
        foreach ($base as $i => $value) {
            $variation = (crc32($name.$i) % 3) - 1; // -1, 0, atau 1
            $levels[] = max(1, min(5, $value + ($value <= 1 ? max(0, $variation) : $variation)));
        }

        return $levels;
    }
}