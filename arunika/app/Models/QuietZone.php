<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuietZone extends Model
{
    public const CATEGORIES = ['park', 'library', 'cafe', 'other'];

    public const STATUSES = ['pending', 'approved', 'rejected'];

    protected $fillable = ['name', 'category', 'address', 'latitude', 'longitude', 'description', 'created_by'];

    protected function casts(): array
    {
        return ['latitude' => 'float', 'longitude' => 'float', 'reviewed_at' => 'datetime'];
    }

    /**
     * Secara bawaan hanya zona yang sudah disetujui admin yang terlihat di seluruh aplikasi
     * (peta, laporan, sesi pertemuan, check-in). Halaman admin dan "usulanku" memakai
     * withoutGlobalScopes() agar bisa melihat zona yang masih menunggu atau ditolak.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('approved', function (Builder $query) {
            $query->where('quiet_zones.status', 'approved');
        });
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function comfortReports(): HasMany
    {
        return $this->hasMany(ComfortReport::class);
    }

    public function meetups(): HasMany
    {
        return $this->hasMany(Meetup::class);
    }

    /**
     * Tambahkan kolom distance_km (rumus haversine, MySQL) dan batasi pada radius.
     * Panggil sebelum withAvg()/withCount() agar kolom quiet_zones.* tetap ikut terpilih.
     */
    public function scopeNear(Builder $query, float $lat, float $lng, float $radiusKm): Builder
    {
        return $query
            ->selectRaw(
                'quiet_zones.*, (6371 * acos(least(1, cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude))))) as distance_km',
                [$lat, $lng, $lat]
            )
            ->having('distance_km', '<=', $radiusKm)
            ->orderBy('distance_km');
    }

    /** Rata-rata tingkat kenyamanan dan jumlah laporan. */
    public function scopeWithComfort(Builder $query): Builder
    {
        return $query
            ->withAvg('comfortReports as avg_noise', 'noise_level')
            ->withAvg('comfortReports as avg_crowd', 'crowd_level')
            ->withAvg('comfortReports as avg_lighting', 'lighting_level')
            ->withCount('comfortReports as reports_count');
    }
}
