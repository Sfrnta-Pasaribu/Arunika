<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ComfortReport;
use App\Models\QuietZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class QuietZoneController extends Controller
{
    /**
     * GET /quiet-zones
     * Filter: lat, lng, radius_km (default 5), category, q, max_noise, max_crowd.
     * Catatan: max_noise/max_crowd hanya meloloskan zona yang sudah punya laporan.
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90', 'required_with:lng'],
            'lng' => ['nullable', 'numeric', 'between:-180,180', 'required_with:lat'],
            'radius_km' => ['nullable', 'numeric', 'between:0.1,50'],
            'category' => ['nullable', Rule::in(QuietZone::CATEGORIES)],
            'max_noise' => ['nullable', 'numeric', 'between:1,5'],
            'max_crowd' => ['nullable', 'numeric', 'between:1,5'],
            'q' => ['nullable', 'string', 'max:80'],
        ]);

        $query = QuietZone::query();

        if ($request->filled('lat')) {
            $query->near((float) $request->lat, (float) $request->lng, (float) $request->input('radius_km', 5));
        } else {
            $query->orderBy('name');
        }

        $query->withComfort();

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }
        if ($request->filled('q')) {
            $query->where('name', 'like', '%'.$request->q.'%');
        }
        if ($request->filled('max_noise')) {
            $query->having('avg_noise', '<=', (float) $request->max_noise);
        }
        if ($request->filled('max_crowd')) {
            $query->having('avg_crowd', '<=', (float) $request->max_crowd);
        }

        return response()->json($query->limit(200)->get());
    }

    /** GET /quiet-zones/{zone} — detail, 5 laporan terbaru, dan meetup yang akan datang. */
    public function show(QuietZone $zone): JsonResponse
    {
        $zone = QuietZone::withComfort()->findOrFail($zone->id);

        $zone->setRelation('latest_reports', ComfortReport::where('quiet_zone_id', $zone->id)
            ->with('user:id,name')->latest()->limit(5)->get());

        $zone->setRelation('upcoming_meetups', $zone->meetups()
            ->where('status', 'open')->where('starts_at', '>=', now())
            ->with('host:id,name')->withCount('participants')
            ->orderBy('starts_at')->limit(10)->get());

        return response()->json($zone);
    }

    /** POST /quiet-zones — pengguna mengusulkan zona tenang baru. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'category' => ['required', Rule::in(QuietZone::CATEGORIES)],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $zone = QuietZone::create($data + ['created_by' => $request->user()->id]);

        return response()->json($zone, 201);
    }
}
