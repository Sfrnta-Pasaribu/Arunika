<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CheckIn;
use App\Models\UnplugSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnplugSessionController extends Controller
{
    /** GET /unplug-sessions — riwayat sesi jeda layar. */
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->unplugSessions()->latest('started_at')->paginate(20)
        );
    }

    /** POST /unplug-sessions — mulai timer. Hitung mundur dijalankan di frontend. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'planned_minutes' => ['required', 'integer', 'between:5,180'],
            'check_in_id' => ['nullable', 'integer'],
            'calm_before' => ['nullable', 'integer', 'between:1,5'],
        ]);

        $user = $request->user();

        if ($user->unplugSessions()->whereNull('ended_at')->exists()) {
            return response()->json(['message' => 'Masih ada sesi jeda layar yang berjalan.'], 409);
        }

        if (! empty($data['check_in_id'])
            && ! CheckIn::where('id', $data['check_in_id'])->where('user_id', $user->id)->exists()) {
            return response()->json(['message' => 'Check-in tidak ditemukan.'], 422);
        }

        $session = UnplugSession::create($data + ['user_id' => $user->id, 'started_at' => now()]);

        return response()->json($session, 201);
    }

    /** PATCH /unplug-sessions/{session}/finish — tutup sesi sekaligus simpan refleksi singkat. */
    public function finish(Request $request, UnplugSession $session): JsonResponse
    {
        abort_unless($session->user_id === $request->user()->id, 403);

        if ($session->ended_at) {
            return response()->json(['message' => 'Sesi ini sudah selesai.'], 409);
        }

        $data = $request->validate([
            'completed' => ['required', 'boolean'],
            'calm_after' => ['nullable', 'integer', 'between:1,5'],
            'reflection' => ['nullable', 'string', 'max:500'],
        ]);

        $session->update($data + ['ended_at' => now()]);

        return response()->json($session);
    }

    /** GET /me/stats — ringkasan perkembangan rasa tenang. */
    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();
        $done = $user->unplugSessions()->whereNotNull('ended_at');

        $totals = (clone $done)->selectRaw(
            'COUNT(*) as total_sessions,
             COALESCE(SUM(completed), 0) as completed_sessions,
             COALESCE(SUM(TIMESTAMPDIFF(MINUTE, started_at, ended_at)), 0) as total_minutes,
             AVG(CASE WHEN calm_before IS NOT NULL AND calm_after IS NOT NULL THEN calm_after - calm_before END) as avg_calm_gain'
        )->first();

        $trend = (clone $done)->whereNotNull('calm_before')->whereNotNull('calm_after')
            ->latest('started_at')->limit(14)
            ->get(['id', 'started_at', 'calm_before', 'calm_after'])
            ->reverse()->values();

        return response()->json([
            'total_sessions' => (int) $totals->total_sessions,
            'completed_sessions' => (int) $totals->completed_sessions,
            'total_minutes' => (int) $totals->total_minutes,
            'avg_calm_gain' => $totals->avg_calm_gain !== null ? round((float) $totals->avg_calm_gain, 2) : null,
            'zones_visited' => $user->checkIns()->distinct('quiet_zone_id')->count('quiet_zone_id'),
            'calm_trend' => $trend,
        ]);
    }
}
