<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Meetup extends Model
{
    public const ENERGY_LEVELS = ['low', 'medium'];

    protected $fillable = [
        'quiet_zone_id', 'host_id', 'title', 'description', 'activity_type',
        'energy_level', 'starts_at', 'ends_at', 'capacity', 'status',
    ];

    protected function casts(): array
    {
        return ['starts_at' => 'datetime', 'ends_at' => 'datetime'];
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(QuietZone::class, 'quiet_zone_id');
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'meetup_participants')->withTimestamps();
    }
}
