<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meetups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiet_zone_id')->constrained()->cascadeOnDelete();
            $table->foreignId('host_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 120);
            $table->text('description')->nullable();
            $table->string('activity_type', 40); // baca hening, jalan pagi, menggambar, dll
            $table->string('energy_level', 10)->default('low'); // low, medium
            $table->dateTime('starts_at');
            $table->dateTime('ends_at')->nullable();
            $table->unsignedTinyInteger('capacity')->default(6);
            $table->string('status', 12)->default('open'); // open, cancelled
            $table->timestamps();

            $table->index(['status', 'starts_at']);
            $table->index('energy_level');
        });

        Schema::create('meetup_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meetup_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['meetup_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meetup_participants');
        Schema::dropIfExists('meetups');
    }
};
