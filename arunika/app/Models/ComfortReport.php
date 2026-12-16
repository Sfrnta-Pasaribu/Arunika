<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComfortReport extends Model
{
    protected $fillable = ['quiet_zone_id', 'user_id', 'noise_level', 'crowd_level', 'lighting_level', 'note'];

    public function zone(): BelongsTo
    {
        return $this->belongsTo(QuietZone::class, 'quiet_zone_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
