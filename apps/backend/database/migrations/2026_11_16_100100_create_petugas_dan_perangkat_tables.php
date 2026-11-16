<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Profil petugas dan perangkat Android terdaftar (A-61, A-63).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('petugas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->unique()->constrained('users');
            $table->string('kode_petugas', 20)->unique();
            $table->string('no_hp', 20)->nullable();
            $table->foreignUuid('rumah_id')->nullable()->constrained('rumah');
            $table->text('catatan')->nullable();
            $table->timestampsTz();
            $table->softDeletesTz();
        });

        Schema::create('perangkat', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users');
            $table->string('device_id', 100);
            $table->string('nama_perangkat', 100)->nullable();
            $table->string('platform', 20)->default('android');
            $table->string('versi_aplikasi', 20)->nullable();
            $table->unsignedBigInteger('token_id')->nullable(); // personal_access_tokens.id
            $table->timestampTz('terakhir_sync_at')->nullable();
            $table->timestampTz('terakhir_dilihat_at')->nullable();
            $table->timestampTz('dicabut_at')->nullable();
            $table->foreignUuid('dicabut_oleh')->nullable()->constrained('users');
            $table->timestampsTz();
            $table->unique(['user_id', 'device_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('perangkat');
        Schema::dropIfExists('petugas');
    }
};
