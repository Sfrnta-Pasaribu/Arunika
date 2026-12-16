<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ComfortReport;
use App\Models\QuietZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ComfortReportController extends Controller
{
    /** GET /quiet-zones/{zone}/reports */
    public function index(QuietZone $zone): JsonResponse
    {
        return response()->json(
            $zone->comfortReports()->with('user:id,name')->latest()->paginate(20)
        );
    }

    /** POST /quiet-zones/{zone}/reports — skala 1-5, maksimal 1 laporan per pengguna per zona per 6 jam. */
    public function store(Request $request, QuietZone $zone): JsonResponse
    {
        $data = $request->validate([
            'noise_level' => ['required', 'integer', 'between:1,5'],
            'crowd_level' => ['required', 'integer', 'between:1,5'],
            'lighting_level' => ['required', 'integer', 'between:1,5'],
            'note' => ['nullable', 'string', 'max:280'],
        ]);

        $recent = ComfortReport::where('quiet_zone_id', $zone->id)
            ->where('user_id', $request->user()->id)
            ->where('created_at', '>=', now()->subHours(6))
            ->exists();

        if ($recent) {
            return response()->json(['message' => 'Kamu sudah melaporkan zona ini dalam 6 jam terakhir.'], 429);
        }

        $report = ComfortReport::create($data + [
            'quiet_zone_id' => $zone->id,
            'user_id' => $request->user()->id,
        ]);

        return response()->json($report, 201);
    }
}
