<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Meetup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class MeetupController extends Controller
{
    /** GET /meetups — filter: quiet_zone_id, energy_level, activity_type. Hanya yang akan datang. */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'quiet_zone_id' => ['nullable', 'integer', 'exists:quiet_zones,id'],
            'energy_level' => ['nullable', Rule::in(Meetup::ENERGY_LEVELS)],
            'activity_type' => ['nullable', 'string', 'max:40'],
        ]);

        $query = Meetup::query()
            ->where('status', 'open')
            ->where('starts_at', '>=', now())
            ->with(['zone:id,name,latitude,longitude', 'host:id,name'])
            ->withCount('participants')
            ->orderBy('starts_at');

        foreach (['quiet_zone_id', 'energy_level', 'activity_type'] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->input($filter));
            }
        }

        return response()->json($query->paginate(20));
    }

    /** GET /meetups/{meetup} */
    public function show(Meetup $meetup): JsonResponse
    {
        $meetup->load(['zone:id,name,latitude,longitude', 'host:id,name', 'participants:id,name'])
            ->loadCount('participants');

        return response()->json($meetup);
    }

    /** POST /meetups — host otomatis menjadi peserta pertama. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'quiet_zone_id' => ['required', 'integer', 'exists:quiet_zones,id'],
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'activity_type' => ['required', 'string', 'max:40'],
            'energy_level' => ['required', Rule::in(Meetup::ENERGY_LEVELS)],
            'starts_at' => ['required', 'date', 'after:now'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'capacity' => ['required', 'integer', 'between:2,12'],
        ]);

        $meetup = DB::transaction(function () use ($data, $request) {
            $meetup = Meetup::create($data + ['host_id' => $request->user()->id]);
            $meetup->participants()->attach($request->user()->id);

            return $meetup;
        });

        return response()->json($meetup->load('zone:id,name', 'host:id,name')->loadCount('participants'), 201);
    }

    /** POST /meetups/{meetup}/join — dikunci agar kuota tidak terlampaui saat banyak yang bergabung bersamaan. */
    public function join(Request $request, Meetup $meetup): JsonResponse
    {
        $result = DB::transaction(function () use ($request, $meetup) {
            $locked = Meetup::lockForUpdate()->findOrFail($meetup->id);

            if ($locked->status !== 'open' || $locked->starts_at->isPast()) {
                return ['Sesi ini sudah tidak menerima peserta.', 409];
            }
            if ($locked->participants()->where('users.id', $request->user()->id)->exists()) {
                return ['Kamu sudah bergabung di sesi ini.', 409];
            }
            if ($locked->participants()->count() >= $locked->capacity) {
                return ['Kuota sesi sudah penuh.', 409];
            }

            $locked->participants()->attach($request->user()->id);

            return [null, 200];
        });

        if ($result[0]) {
            return response()->json(['message' => $result[0]], $result[1]);
        }

        return response()->json(['message' => 'Berhasil bergabung.']);
    }

    /** DELETE /meetups/{meetup}/leave */
    public function leave(Request $request, Meetup $meetup): JsonResponse
    {
        if ($meetup->host_id === $request->user()->id) {
            return response()->json(['message' => 'Host tidak bisa keluar. Batalkan sesi jika perlu.'], 422);
        }

        $meetup->participants()->detach($request->user()->id);

        return response()->json(['message' => 'Kamu sudah keluar dari sesi.']);
    }

    /** DELETE /meetups/{meetup} — hanya host; status menjadi cancelled. */
    public function destroy(Request $request, Meetup $meetup): JsonResponse
    {
        abort_unless($meetup->host_id === $request->user()->id, 403, 'Hanya host yang bisa membatalkan sesi.');

        $meetup->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Sesi dibatalkan.']);
    }

    /** GET /me/meetups — sesi yang kuikuti atau kuhost. */
    public function mine(Request $request): JsonResponse
    {
        $meetups = $request->user()->joinedMeetups()
            ->with(['zone:id,name', 'host:id,name'])
            ->withCount('participants')
            ->orderByDesc('starts_at')
            ->paginate(20);

        return response()->json($meetups);
    }
}
