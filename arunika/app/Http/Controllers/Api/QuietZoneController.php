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

    /**
     * GET /quiet-zones/{zone} — detail, 5 laporan terbaru, dan meetup yang akan datang.
     * Zona yang belum disetujui hanya bisa dibuka oleh pengusulnya dan admin.
     */
    public function show(Request $request, int $zone): JsonResponse
    {
        $model = QuietZone::withoutGlobalScopes()->findOrFail($zone);

        if ($model->status !== 'approved') {
            $viewer = $request->user('sanctum');
            abort_unless($viewer && ($viewer->is_admin || $viewer->id === $model->created_by), 404);
        }

        $zone = QuietZone::withoutGlobalScopes()->withComfort()->findOrFail($zone);

        $zone->setRelation('latest_reports', ComfortReport::where('quiet_zone_id', $zone->id)
            ->with('user:id,name')->latest()->limit(5)->get());

        $zone->setRelation('upcoming_meetups', $zone->meetups()
            ->where('status', 'open')->where('starts_at', '>=', now())
            ->with('host:id,name')->withCount('participants')
            ->orderBy('starts_at')->limit(10)->get());

        return response()->json($zone);
    }

    /** GET /me/zones — usulan zona milik pengguna beserta statusnya. */
    public function mine(Request $request): JsonResponse
    {
        $zones = QuietZone::withoutGlobalScopes()
            ->where('created_by', $request->user()->id)
            ->latest()
            ->get(['id', 'name', 'category', 'status', 'rejection_reason', 'created_at']);

        return response()->json($zones);
    }

    /** POST /quiet-zones — pengguna mengusulkan zona tenang baru (menunggu persetujuan admin). */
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

        $user = $request->user();

        $zone = new QuietZone($data);
        $zone->created_by = $user->id;
        // usulan pengguna biasa menunggu persetujuan admin; usulan admin langsung tayang
        $zone->status = $user->is_admin ? 'approved' : 'pending';
        if ($user->is_admin) {
            $zone->reviewed_by = $user->id;
            $zone->reviewed_at = now();
        }
        $zone->save();

        return response()->json($zone->only(['id', 'name', 'category', 'latitude', 'longitude', 'status']), 201);
    }
}
