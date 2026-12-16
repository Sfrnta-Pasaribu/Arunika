<?php

namespace App\Support;

/**
 * Mengubah hasil Overpass API (OpenStreetMap) menjadi daftar zona tenang.
 * Murni PHP tanpa ketergantungan Laravel, jadi mudah diuji.
 */
class OsmZoneParser
{
    /** Jenis zona ARUNIKA dari tag OSM, atau null jika bukan yang kita cari. */
    public static function category(array $tags): ?string
    {
        if (($tags['leisure'] ?? null) === 'park') {
            return 'park';
        }
        if (($tags['amenity'] ?? null) === 'library') {
            return 'library';
        }
        if (($tags['amenity'] ?? null) === 'cafe') {
            return 'cafe';
        }

        return null;
    }

    /** [lat, lng]. Titik memakai lat/lon langsung, area (way/relation) memakai `center`. */
    public static function coordinates(array $element): ?array
    {
        if (isset($element['lat'], $element['lon'])) {
            return [(float) $element['lat'], (float) $element['lon']];
        }
        if (isset($element['center']['lat'], $element['center']['lon'])) {
            return [(float) $element['center']['lat'], (float) $element['center']['lon']];
        }

        return null;
    }

    public static function address(array $tags): ?string
    {
        $street = trim(($tags['addr:street'] ?? '').' '.($tags['addr:housenumber'] ?? ''));
        $parts = array_filter([
            $street,
            $tags['addr:suburb'] ?? ($tags['addr:subdistrict'] ?? null),
            $tags['addr:city'] ?? null,
        ]);
        $address = implode(', ', $parts);

        return $address !== '' ? mb_substr($address, 0, 255) : null;
    }

    /** Perkiraan seberapa dikenal sebuah tempat: makin banyak tag terisi, makin besar skornya. */
    public static function score(array $tags): int
    {
        $score = count($tags);
        foreach (['wikipedia', 'wikidata', 'website', 'opening_hours', 'operator', 'name:en', 'phone'] as $key) {
            if (isset($tags[$key])) {
                $score += 3;
            }
        }

        return $score;
    }

    /**
     * @param  array  $elements  isi `elements` dari respons Overpass
     * @param  array  $limits    contoh ['park' => 12, 'library' => 8, 'cafe' => 4]
     * @return array<int, array{name:string,category:string,address:?string,latitude:float,longitude:float,description:string,score:int}>
     */
    public static function parse(array $elements, array $limits): array
    {
        $labels = ['park' => 'Taman', 'library' => 'Perpustakaan', 'cafe' => 'Kafe'];
        $byCategory = ['park' => [], 'library' => [], 'cafe' => []];
        $seen = [];

        foreach ($elements as $element) {
            $tags = $element['tags'] ?? [];
            $name = trim((string) ($tags['name'] ?? ''));
            $category = self::category($tags);
            $coords = self::coordinates($element);

            if ($name === '' || $category === null || $coords === null) {
                continue;
            }

            // Buang duplikat: nama sama pada kotak ~1 km yang sama (satu taman sering punya beberapa poligon).
            $key = $category.'|'.mb_strtolower($name).'|'.round($coords[0], 2).'|'.round($coords[1], 2);
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;

            $byCategory[$category][] = [
                'name' => mb_substr($name, 0, 120),
                'category' => $category,
                'address' => self::address($tags),
                'latitude' => round($coords[0], 7),
                'longitude' => round($coords[1], 7),
                'description' => $labels[$category].'. Sumber lokasi: OpenStreetMap.',
                'score' => self::score($tags),
            ];
        }

        $result = [];
        foreach ($byCategory as $category => $list) {
            usort($list, fn ($a, $b) => $b['score'] <=> $a['score']);
            $result = array_merge($result, array_slice($list, 0, max(0, (int) ($limits[$category] ?? 0))));
        }

        return $result;
    }
}
