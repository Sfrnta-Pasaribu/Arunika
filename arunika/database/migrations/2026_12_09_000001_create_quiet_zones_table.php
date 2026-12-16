<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quiet_zones', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category', 20)->default('other'); // park, library, cafe, other
            $table->string('address')->nullable();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->text('description')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['latitude', 'longitude']);
            $table->index('category');
        });

        // Skala 1-5. noise: 1 sangat sepi..5 bising | crowd: 1 lengang..5 padat | lighting: 1 redup..5 terang
        Schema::create('comfort_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiet_zone_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('noise_level');
            $table->unsignedTinyInteger('crowd_level');
            $table->unsignedTinyInteger('lighting_level');
            $table->string('note', 280)->nullable();
            $table->timestamps();

            $table->index(['quiet_zone_id', 'created_at']);
            $table->index(['user_id', 'quiet_zone_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comfort_reports');
        Schema::dropIfExists('quiet_zones');
    }
};
