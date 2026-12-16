<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Frontend React (hasil `npm run build` di arunika-web)
|--------------------------------------------------------------------------
| Semua alamat selain /api dan /app (file aset) mengembalikan index.html,
| lalu React Router yang menentukan halaman yang tampil. Ini membuat alamat
| seperti /zones/1 tetap bisa dibuka langsung atau dimuat ulang.
*/
Route::get('/{any?}', function () {
    $index = public_path('app/index.html');

    abort_unless(
        file_exists($index),
        404,
        'Frontend belum di-build. Jalankan "npm run build" di folder arunika-web.'
    );

    return response()->file($index, ['Content-Type' => 'text/html; charset=UTF-8']);
})->where('any', '^(?!api(/|$)|app/).*$');
