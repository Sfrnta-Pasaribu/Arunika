<?php

use App\Http\Controllers\Api\AdminZoneController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CheckInController;
use App\Http\Controllers\Api\ComfortReportController;
use App\Http\Controllers\Api\MeetupController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\QuietZoneController;
use App\Http\Controllers\Api\UnplugSessionController;
use Illuminate\Support\Facades\Route;

// Publik
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::get('/quiet-zones', [QuietZoneController::class, 'index']);
Route::get('/quiet-zones/{zone}', [QuietZoneController::class, 'show']);
Route::get('/quiet-zones/{zone}/reports', [ComfortReportController::class, 'index']);
Route::get('/meetups', [MeetupController::class, 'index']);
Route::get('/meetups/{meetup}', [MeetupController::class, 'show']);
Route::get('/users/{user}', [ProfileController::class, 'show']);

// Perlu login
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [ProfileController::class, 'update']);
    Route::post('/me/avatar', [ProfileController::class, 'updateAvatar'])->middleware('throttle:10,1');
    Route::delete('/me/avatar', [ProfileController::class, 'destroyAvatar']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me/meetups', [MeetupController::class, 'mine']);
    Route::get('/me/stats', [UnplugSessionController::class, 'stats']);
    Route::get('/me/zones', [QuietZoneController::class, 'mine']);

    // Khusus admin (diperiksa di AdminZoneController)
    Route::get('/admin/zones', [AdminZoneController::class, 'index']);
    Route::put('/admin/zones/{zone}', [AdminZoneController::class, 'update']);
    Route::post('/admin/zones/{zone}/approve', [AdminZoneController::class, 'approve']);
    Route::post('/admin/zones/{zone}/reject', [AdminZoneController::class, 'reject']);

    Route::post('/quiet-zones', [QuietZoneController::class, 'store']);
    Route::post('/quiet-zones/{zone}/reports', [ComfortReportController::class, 'store']);

    Route::post('/meetups', [MeetupController::class, 'store']);
    Route::post('/meetups/{meetup}/join', [MeetupController::class, 'join']);
    Route::delete('/meetups/{meetup}/leave', [MeetupController::class, 'leave']);
    Route::delete('/meetups/{meetup}', [MeetupController::class, 'destroy']);

    Route::get('/check-ins', [CheckInController::class, 'index']);
    Route::post('/check-ins', [CheckInController::class, 'store']);
    Route::patch('/check-ins/{checkIn}/checkout', [CheckInController::class, 'checkout']);

    Route::get('/unplug-sessions', [UnplugSessionController::class, 'index']);
    Route::post('/unplug-sessions', [UnplugSessionController::class, 'store']);
    Route::patch('/unplug-sessions/{session}/finish', [UnplugSessionController::class, 'finish']);
});
