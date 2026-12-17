<?php

namespace App\Support;

/**
 * Membaca dan menulis berkas CSV zona tenang.
 * Kolom (baris pertama sebagai judul): name,category,latitude,longitude,address,description
 * Baris kosong dan baris berawalan # diabaikan. Murni PHP tanpa Laravel agar mudah diuji.
 */
class ZoneCsvParser
{
    public const CATEGORIES = ['park', 'library', 'cafe', 'other'];

    /**
     * @return array{zones: array<int, array>, errors: array<int, string>}
     */
    public static function parse(string $content): array
    {
        $content = preg_replace('/^\xEF\xBB\xBF/', '', $content); // buang BOM dari Excel
        $lines = preg_split('/\R/', $content);
        $lines = array_values(array_filter($lines, fn ($l) => trim($l) !== '' && ! str_starts_with(trim($l), '#')));

        if (count($lines) < 2) {
            return ['zones' => [], 'errors' => ['Berkas kosong atau hanya berisi baris judul.']];
        }

        $header = array_map(fn ($h) => strtolower(trim($h)), str_getcsv(array_shift($lines), ',', '"', ''));
        foreach (['name', 'category', 'latitude', 'longitude'] as $required) {
            if (! in_array($required, $header, true)) {
                return ['zones' => [], 'errors' => ["Kolom wajib '$required' tidak ada di baris judul."]];
            }
        }

        $zones = [];
        $errors = [];
        $seen = [];

        foreach ($lines as $i => $line) {
            $number = $i + 2; // nomor baris data (baris 1 = judul)
            $cells = str_getcsv($line, ',', '"', '');
            $row = [];
            foreach ($header as $idx => $key) {
                $row[$key] = isset($cells[$idx]) ? trim($cells[$idx]) : '';
            }

            $name = $row['name'];
            $category = strtolower($row['category']);
            $lat = str_replace(',', '.', $row['latitude']);
            $lng = str_replace(',', '.', $row['longitude']);

            if ($name === '') {
                $errors[] = "Baris $number: nama kosong.";

                continue;
            }
            if (! in_array($category, self::CATEGORIES, true)) {
                $errors[] = "Baris $number ($name): jenis '$category' tidak dikenal. Pilih: ".implode(', ', self::CATEGORIES).'.';

                continue;
            }
            if (! is_numeric($lat) || ! is_numeric($lng) || abs((float) $lat) > 90 || abs((float) $lng) > 180) {
                $errors[] = "Baris $number ($name): koordinat tidak valid ('{$row['latitude']}', '{$row['longitude']}').";

                continue;
            }
            if (isset($seen[mb_strtolower($name)])) {
                $errors[] = "Baris $number ($name): nama ganda, dilewati.";

                continue;
            }
            $seen[mb_strtolower($name)] = true;

            $zones[] = [
                'name' => mb_substr($name, 0, 120),
                'category' => $category,
                'latitude' => round((float) $lat, 7),
                'longitude' => round((float) $lng, 7),
                'address' => ($row['address'] ?? '') !== '' ? mb_substr($row['address'], 0, 255) : null,
                'description' => ($row['description'] ?? '') !== '' ? mb_substr($row['description'], 0, 1000) : null,
            ];
        }

        return ['zones' => $zones, 'errors' => $errors];
    }

    /** Menambahkan baris zona di akhir berkas CSV (membuat berkas + judul bila belum ada). */
    public static function append(string $path, array $zones): void
    {
        $needsHeader = ! is_file($path) || filesize($path) === 0;
        $needsNewline = false;

        if (! $needsHeader) {
            $fh = fopen($path, 'rb');
            fseek($fh, -1, SEEK_END);
            $needsNewline = fread($fh, 1) !== "\n";
            fclose($fh);
        }

        $fh = fopen($path, 'ab');
        if ($needsHeader) {
            fputcsv($fh, ['name', 'category', 'latitude', 'longitude', 'address', 'description'], ',', '"', '');
        }
        if ($needsNewline) {
            fwrite($fh, "\n");
        }
        foreach ($zones as $z) {
            fputcsv($fh, [
                $z['name'], $z['category'], $z['latitude'], $z['longitude'],
                $z['address'] ?? '', $z['description'] ?? '',
            ], ',', '"', '');
        }
        fclose($fh);
    }
}
