<?php

namespace App\Support;

/**
 * Mengambil nama tempat dan koordinat dari tautan lengkap Google Maps
 * (yang disalin dari bilah alamat peramban). Murni PHP tanpa Laravel.
 *
 * Contoh tautan yang dikenali:
 *   https://www.google.com/maps/place/Taman+Suropati/@-6.1995,106.833,17z/data=...!3d-6.1995!4d106.8331...
 */
class GoogleMapsLinkParser
{
    /** @return array{name:string,latitude:float,longitude:float}|array{error:string} */
    public static function parse(string $url): array
    {
        $url = trim($url);

        if ($url === '') {
            return ['error' => 'baris kosong'];
        }
        if (preg_match('#^https?://(maps\.app\.goo\.gl|goo\.gl/maps)#i', $url)) {
            return ['error' => 'tautan pendek (maps.app.goo.gl) tidak bisa dibaca. Buka tautannya di peramban, lalu salin alamat lengkap dari bilah alamat'];
        }
        if (! preg_match('#^https?://#i', $url) || stripos($url, 'google.') === false) {
            return ['error' => 'bukan tautan Google Maps'];
        }
        if (! preg_match('#/maps/place/([^/@?]+)#i', $url, $m)) {
            return ['error' => 'bukan halaman sebuah tempat. Pilih satu tempat di Google Maps sampai alamatnya berbentuk .../maps/place/NAMA/...'];
        }

        $name = trim(urldecode(str_replace('+', ' ', $m[1])));
        if ($name === '' || preg_match('/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/', $name)) {
            return ['error' => 'tautan tidak memuat nama tempat'];
        }

        // titik penanda (!3d..!4d..) lebih tepat daripada pusat tampilan peta (@lat,lng)
        if (preg_match('/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/', $url, $c)
            || preg_match('/@(-?\d+\.\d+),(-?\d+\.\d+)/', $url, $c)) {
            $lat = (float) $c[1];
            $lng = (float) $c[2];
            if (abs($lat) <= 90 && abs($lng) <= 180) {
                return ['name' => mb_substr($name, 0, 120), 'latitude' => round($lat, 7), 'longitude' => round($lng, 7)];
            }
        }

        return ['error' => 'koordinat tidak ditemukan di tautan'];
    }

    /** Tebakan jenis dari nama tempat; bisa diubah manual di zones.csv. */
    public static function guessCategory(string $name): string
    {
        $n = mb_strtolower($name);

        foreach (['perpustakaan', 'library', 'taman baca', 'pustaka'] as $word) {
            if (str_contains($n, $word)) {
                return 'library';
            }
        }
        foreach (['kafe', 'cafe', 'café', 'coffee', 'kopi'] as $word) {
            if (str_contains($n, $word)) {
                return 'cafe';
            }
        }
        foreach (['taman', 'park', 'hutan kota', 'lapangan', 'kebun'] as $word) {
            if (str_contains($n, $word)) {
                return 'park';
            }
        }

        return 'other';
    }
}
