<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Meetup;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProfileController extends Controller
{
    private const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

    /** GET /users/{user} — profil publik (tanpa email). */
    public function show(User $user): JsonResponse
    {
        $hostedCount = Meetup::where('host_id', $user->id)->where('status', 'open')->count();
        $joinedCount = $user->joinedMeetups()
            ->where('status', 'open')
            ->where('host_id', '!=', $user->id)
            ->count();

        $upcoming = Meetup::with('zone:id,name')
            ->withCount('participants')
            ->where('host_id', $user->id)
            ->where('status', 'open')
            ->where('starts_at', '>=', now())
            ->orderBy('starts_at')
            ->limit(10)
            ->get(['id', 'quiet_zone_id', 'title', 'activity_type', 'energy_level', 'starts_at', 'capacity']);

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'bio' => $user->bio,
            'avatar_url' => $user->avatar_url,
            'joined_at' => $user->created_at,
            'stats' => ['hosted' => $hostedCount, 'joined' => $joinedCount],
            'upcoming' => $upcoming,
        ]);
    }

    /** PUT /me — ubah nama dan bio milik sendiri. */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'bio' => ['nullable', 'string', 'max:300'],
        ]);

        $user = $request->user();
        $user->name = trim($data['name']);
        $user->bio = isset($data['bio']) && trim($data['bio']) !== '' ? trim($data['bio']) : null;
        $user->save();

        return response()->json($user);
    }

    /**
     * POST /me/avatar — foto profil dikirim sebagai data URL base64 (JPG, PNG, atau WebP).
     * Browser sudah mengecilkannya; di sini tetap divalidasi ulang isi dan ukurannya.
     */
    public function updateAvatar(Request $request): JsonResponse
    {
        $data = $request->validate(['avatar' => ['required', 'string', 'max:3000000']]);

        if (! preg_match('#^data:image/(?:jpeg|png|webp);base64,(.+)$#s', $data['avatar'], $m)) {
            abort(422, 'Format foto harus JPG, PNG, atau WebP.');
        }

        $binary = base64_decode($m[1], true);
        if ($binary === false || $binary === '' || strlen($binary) > self::MAX_AVATAR_BYTES) {
            abort(422, 'Foto tidak valid atau lebih dari 2 MB.');
        }

        $info = @getimagesizefromstring($binary);
        $extensions = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
        $extension = $info ? ($extensions[$info[2]] ?? null) : null;
        if (! $extension || $info[0] > 4000 || $info[1] > 4000) {
            abort(422, 'Berkas bukan gambar JPG, PNG, atau WebP yang valid.');
        }

        $directory = public_path('avatars');
        if (! is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        $user = $request->user();
        $name = $user->id.'-'.Str::random(12).'.'.$extension;
        file_put_contents($directory.'/'.$name, $binary);

        $this->removeFile($user->getAttributes()['avatar_path'] ?? null);
        $user->avatar_path = 'avatars/'.$name;
        $user->save();

        return response()->json($user->fresh());
    }

    /** DELETE /me/avatar — hapus foto profil. */
    public function destroyAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->removeFile($user->getAttributes()['avatar_path'] ?? null);
        $user->avatar_path = null;
        $user->save();

        return response()->json($user->fresh());
    }

    private function removeFile(?string $path): void
    {
        if ($path && preg_match('#^avatars/[A-Za-z0-9._-]+$#', $path)) {
            @unlink(public_path($path));
        }
    }
}
