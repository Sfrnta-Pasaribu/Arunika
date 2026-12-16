<?php

namespace App\Console\Commands;

use App\Models\ComfortReport;
use App\Models\QuietZone;
use App\Models\User;
use App\Support\ZoneCsvParser;
use Illuminate\Console\Command;

class ImportCsvZones extends Command
{
    protected $signature = 'arunika:import-csv
        {file=database/data/zones.csv : Lokasi berkas CSV (relatif terhadap folder proyek)}
        {--demo-reports : Tambahkan satu laporan "data demo" per zona baru}
        {--remove-sample : Hapus zona fiktif "Kafe Baca Contoh" dari seeder lama}
        {--dry-run : Tampilkan hasil saja tanpa menyimpan}';

    protected $description = 'Impor zona tenang dari berkas CSV (cadangan jika OpenStreetMap tidak bisa diakses)';

    public function handle(): int
    {
        $path = $this->argument('file');
        if (! str_starts_with($path, '/') && ! preg_match('/^[A-Za-z]:[\\\\\/]/', $path)) {
            $path = base_path($path);
        }

        if (! is_file($path)) {
            $this->error("Berkas tidak ditemukan: $path");

            return self::FAILURE;
        }

        ['zones' => $zones, 'errors' => $errors] = ZoneCsvParser::parse(file_get_contents($path));

        foreach ($errors as $message) {
            $this->warn($message);
        }

        if ($this->option('remove-sample') && ! $this->option('dry-run')) {
            $removed = QuietZone::where('name', 'Kafe Baca Contoh')->delete();
            $this->info($removed ? 'Zona fiktif "Kafe Baca Contoh" dihapus.' : 'Zona fiktif tidak ditemukan (sudah bersih).');
        }

        $existing = QuietZone::pluck('name')->map(fn ($n) => mb_strtolower($n))->all();
        $skipped = array_filter($zones, fn ($z) => in_array(mb_strtolower($z['name']), $existing, true));
        $zones = array_values(array_filter($zones, fn ($z) => ! in_array(mb_strtolower($z['name']), $existing, true)));

        foreach ($skipped as $z) {
            $this->line('Dilewati (sudah ada): '.$z['name']);
        }

        if (empty($zones)) {
            $this->warn('Tidak ada zona baru untuk disimpan.');

            return self::SUCCESS;
        }

        $this->table(
            ['Nama', 'Jenis', 'Lat', 'Lng', 'Alamat'],
            array_map(fn ($z) => [$z['name'], $z['category'], $z['latitude'], $z['longitude'], $z['address'] ?? '-'], $zones)
        );

        if ($this->option('dry-run')) {
            $this->info(count($zones).' zona valid (dry-run, tidak disimpan).');

            return self::SUCCESS;
        }

        $demoUser = $this->option('demo-reports')
            ? User::firstOrCreate(['email' => 'demo@arunika.test'], ['name' => 'Demo Arunika', 'password' => 'password123'])
            : null;

        foreach ($zones as $z) {
            $zone = QuietZone::create($z);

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

    /** Estimasi awal per jenis tempat dengan variasi kecil yang tetap (berdasarkan nama). */
    private function demoLevels(string $category, string $name): array
    {
        $base = ['park' => [2, 2, 4], 'library' => [1, 2, 3], 'cafe' => [3, 3, 2], 'other' => [3, 3, 3]][$category];
        $levels = [];
        foreach ($base as $i => $value) {
            $variation = (crc32($name.$i) % 3) - 1; // -1, 0, atau 1
            $levels[] = max(1, min(5, $value + ($value <= 1 ? max(0, $variation) : $variation)));
        }

        return $levels;
    }
}
