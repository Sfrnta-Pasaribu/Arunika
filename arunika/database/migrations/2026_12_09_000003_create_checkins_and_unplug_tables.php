<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('check_ins', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('quiet_zone_id')->constrained()->cascadeOnDelete();
            $table->foreignId('meetup_id')->nullable()->constrained()->nullOnDelete();
            $table->dateTime('checked_in_at');
            $table->dateTime('checked_out_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'checked_in_at']);
        });

        // Satu baris = satu sesi jeda layar sekaligus refleksi penutupnya.
        Schema::create('unplug_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('check_in_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('planned_minutes');
            $table->dateTime('started_at');
            $table->dateTime('ended_at')->nullable();
            $table->boolean('completed')->default(false); // true jika timer selesai tanpa dihentikan lebih awal
            $table->unsignedTinyInteger('calm_before')->nullable(); // 1-5
            $table->unsignedTinyInteger('calm_after')->nullable();  // 1-5
            $table->text('reflection')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'started_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('unplug_sessions');
        Schema::dropIfExists('check_ins');
    }
};
