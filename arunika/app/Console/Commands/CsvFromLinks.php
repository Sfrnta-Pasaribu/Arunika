<?php

namespace App\Console\Commands;

use App\Support\GoogleMapsLinkParser;
use App\Support\ZoneCsvParser;
use Illuminate\Console\Command;

class CsvFromLinks extends Command
{
    protected $signature = 'arunika:csv-from-links
        {file=database/data/links.txt : Berkas berisi satu tautan Google Maps per baris}
        {--csv=database/data/zones.csv : CSV tujuan}
        {--dry-run : Tampilkan hasil saja tanpa menulis ke CSV}';

    protected $description = 'Ubah daftar tautan Google Maps menjadi baris di zones.csv (nama dan koordinat otomatis)';

    public function handle(): int
    {
        $linksPath = $this->resolve($this->argument('file'));
        $csvPath = $this->resolve($this->option('csv'));

        if (! is_file($linksPath)) {
            $this->error("Berkas tautan tidak ditemukan: $linksPath");

            return self::FAILURE;
        }

        // nama yang sudah ada di CSV tidak ditambahkan lagi
        $existing = [];
        if (is_file($csvPath)) {
            $current = ZoneCsvParser::parse(file_get_contents($csvPath));
            $existing = array_map(fn ($z) => mb_strtolower($z['name']), $current['zones']);
        }

        $rows = [];
        $lines = preg_split('/\R/', file_get_contents($linksPath));

        foreach ($lines as $i => $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            $result = GoogleMapsLinkParser::parse($line);
            if (isset($result['error'])) {
                $this->warn('Baris '.($i + 1).': '.$result['error'].'.');

                continue;
            }

            $key = mb_strtolower($result['name']);
            if (in_array($key, $existing, true)) {
                $this->line('Dilewati (sudah ada di CSV): '.$result['name']);

                continue;
            }
            $existing[] = $key;

            $rows[] = [
                'name' => $result['name'],
                'category' => GoogleMapsLinkParser::guessCategory($result['name']),
                'latitude' => $result['latitude'],
                'longitude' => $result['longitude'],
                'address' => null,
                'description' => null,
            ];
        }

        if (empty($rows)) {
            $this->warn('Tidak ada tempat baru yang bisa ditambahkan.');

            return self::SUCCESS;
        }

        $this->table(
            ['Nama', 'Jenis (tebakan)', 'Lat', 'Lng'],
            array_map(fn ($r) => [$r['name'], $r['category'], $r['latitude'], $r['longitude']], $rows)
        );

        if ($this->option('dry-run')) {
            $this->info(count($rows).' tempat siap ditambahkan (dry-run, CSV tidak diubah).');

            return self::SUCCESS;
        }

        ZoneCsvParser::append($csvPath, $rows);
        $this->info(count($rows).' tempat ditambahkan ke '.$this->option('csv').'.');
        $this->line('Periksa kolom "category" (jenis) di CSV bila tebakannya kurang tepat, lalu jalankan: php artisan arunika:import-csv --dry-run');

        return self::SUCCESS;
    }

    private function resolve(string $path): string
    {
        return (str_starts_with($path, '/') || preg_match('/^[A-Za-z]:[\\\\\/]/', $path)) ? $path : base_path($path);
    }
}
