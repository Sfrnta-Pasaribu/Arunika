<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CheckIn extends Model
{
    protected $fillable = ['user_id', 'quiet_zone_id', 'meetup_id', 'checked_in_at', 'checked_out_at'];

    protected function casts(): array
    {
        return ['checked_in_at' => 'datetime', 'checked_out_at' => 'datetime'];
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(QuietZone::class, 'quiet_zone_id');
    }

    public function meetup(): BelongsTo
    {
        return $this->belongsTo(Meetup::class);
    }
}
