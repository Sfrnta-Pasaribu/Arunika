<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CheckIn;
use App\Models\Meetup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckInController extends Controller
{
    /** GET /check-ins — riwayat milikku. */
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->checkIns()->with('zone:id,name,category')->latest('checked_in_at')->paginate(20)
        );
    }

    /** POST /check-ins — hanya satu check-in aktif per pengguna. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'quiet_zone_id' => ['required', 'integer', 'exists:quiet_zones,id'],
            'meetup_id' => ['nullable', 'integer', 'exists:meetups,id'],
        ]);

        $open = $request->user()->checkIns()->whereNull('checked_out_at')->first();
        if ($open) {
            return response()->json(['message' => 'Kamu masih check-in di sebuah lokasi. Check-out dulu.', 'check_in' => $open], 409);
        }

        if (! empty($data['meetup_id'])) {
            $meetup = Meetup::findOrFail($data['meetup_id']);
            $isParticipant = $meetup->participants()->where('users.id', $request->user()->id)->exists();

            if ($meetup->quiet_zone_id !== (int) $data['quiet_zone_id'] || ! $isParticipant) {
                return response()->json(['message' => 'Sesi tidak cocok dengan lokasi atau kamu bukan peserta.'], 422);
            }
        }

        $checkIn = CheckIn::create($data + [
            'user_id' => $request->user()->id,
            'checked_in_at' => now(),
        ]);

        return response()->json($checkIn->load('zone:id,name'), 201);
    }

    /** PATCH /check-ins/{checkIn}/checkout */
    public function checkout(Request $request, CheckIn $checkIn): JsonResponse
    {
        abort_unless($checkIn->user_id === $request->user()->id, 403);

        if (! $checkIn->checked_out_at) {
            $checkIn->update(['checked_out_at' => now()]);
        }

        return response()->json($checkIn);
    }
}
