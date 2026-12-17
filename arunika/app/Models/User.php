<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'password'];

    protected $hidden = ['password', 'remember_token', 'avatar_path'];

    protected $appends = ['avatar_url'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
        ];
    }

    /** Alamat foto profil (relatif terhadap situs), atau null bila belum ada. */
    protected function avatarUrl(): Attribute
    {
        return Attribute::get(function () {
            $path = $this->attributes['avatar_path'] ?? null;

            return $path ? '/'.$path : null;
        });
    }

    public function joinedMeetups(): BelongsToMany
    {
        return $this->belongsToMany(Meetup::class, 'meetup_participants')->withTimestamps();
    }

    public function checkIns(): HasMany
    {
        return $this->hasMany(CheckIn::class);
    }

    public function unplugSessions(): HasMany
    {
        return $this->hasMany(UnplugSession::class);
    }
}
