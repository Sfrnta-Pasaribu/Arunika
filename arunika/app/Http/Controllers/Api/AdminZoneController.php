<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuietZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminZoneController extends Controller
{
    /** GET /admin/zones?status=pending|approved|rejected — daftar zona beserta jumlah per status. */
    public function index(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        $request->validate([
            'status' => ['nullable', Rule::in(QuietZone::STATUSES)],
            'q' => ['nullable', 'string', 'max:80'],
        ]);
        $status = $request->input('status', 'pending');

        $totals = QuietZone::withoutGlobalScopes()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $zones = QuietZone::withoutGlobalScopes()
            ->with('creator:id,name')
            ->where('status', $status)
            ->when($request->filled('q'), fn ($query) => $query->where('name', 'like', '%'.$request->q.'%'))
            ->orderBy($status === 'pending' ? 'created_at' : 'name')
            ->limit(200)
            ->get();

        return response()->json([
            'counts' => [
                'pending' => (int) ($totals['pending'] ?? 0),
                'approved' => (int) ($totals['approved'] ?? 0),
                'rejected' => (int) ($totals['rejected'] ?? 0),
            ],
            'data' => $zones,
        ]);
    }

    /** PUT /admin/zones/{zone} — admin mengubah data tempat (nama, jenis, alamat, koordinat, deskripsi). */
    public function update(Request $request, int $zone): JsonResponse
    {
        $this->ensureAdmin($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'category' => ['required', Rule::in(QuietZone::CATEGORIES)],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $model = QuietZone::withoutGlobalScopes()->findOrFail($zone);
        $model->fill($data);
        $model->save();

        return response()->json($model);
    }

    /** POST /admin/zones/{zone}/approve */
    public function approve(Request $request, int $zone): JsonResponse
    {
        $this->ensureAdmin($request);

        $model = QuietZone::withoutGlobalScopes()->findOrFail($zone);
        $model->status = 'approved';
        $model->rejection_reason = null;
        $model->reviewed_by = $request->user()->id;
        $model->reviewed_at = now();
        $model->save();

        return response()->json($model);
    }

    /** POST /admin/zones/{zone}/reject — alasan opsional, terlihat oleh pengusul. */
    public function reject(Request $request, int $zone): JsonResponse
    {
        $this->ensureAdmin($request);

        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        $model = QuietZone::withoutGlobalScopes()->findOrFail($zone);
        $model->status = 'rejected';
        $model->rejection_reason = isset($data['reason']) && trim($data['reason']) !== '' ? trim($data['reason']) : null;
        $model->reviewed_by = $request->user()->id;
        $model->reviewed_at = now();
        $model->save();

        return response()->json($model);
    }

    private function ensureAdmin(Request $request): void
    {
        abort_unless($request->user() && $request->user()->is_admin, 403, 'Hanya admin yang bisa mengakses halaman ini.');
    }
}
