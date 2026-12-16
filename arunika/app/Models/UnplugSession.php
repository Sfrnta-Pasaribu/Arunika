<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UnplugSession extends Model
{
    protected $fillable = [
        'user_id', 'check_in_id', 'planned_minutes', 'started_at', 'ended_at',
        'completed', 'calm_before', 'calm_after', 'reflection',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'completed' => 'boolean',
        ];
    }

    public function checkIn(): BelongsTo
    {
        return $this->belongsTo(CheckIn::class);
    }
}
