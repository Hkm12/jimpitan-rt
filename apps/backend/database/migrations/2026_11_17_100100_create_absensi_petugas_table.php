<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Absensi masuk/pulang per jadwal. Waktu resmi = waktu server (K-30);
 * absensi offline diberi status perlu_tinjauan (K-32, A-41). Tanpa GPS (K-33).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('absensi_petugas', function (Blueprint $table) {
            $table->uuid('id')->primary();                  // boleh dibuat perangkat
            $table->foreignUuid('jadwal_id')->unique()->constrained('jadwal_petugas');
            $table->foreignUuid('petugas_id')->constrained('petugas');
            $table->timestampTz('waktu_masuk');
            $table->timestampTz('waktu_pulang')->nullable();
            $table->timestampTz('waktu_masuk_perangkat')->nullable();
            $table->timestampTz('waktu_pulang_perangkat')->nullable();
            $table->string('sumber_masuk', 10)->default('online');
            $table->string('sumber_pulang', 10)->nullable();
            $table->string('status', 16)->default('masuk');
            $table->foreignUuid('perangkat_id')->nullable()->constrained('perangkat');
            $table->foreignUuid('ditinjau_oleh')->nullable()->constrained('users');
            $table->timestampTz('ditinjau_at')->nullable();
            $table->text('catatan')->nullable();
            $table->timestampsTz();
            $table->index(['petugas_id', 'waktu_masuk']);
            $table->index('updated_at');
        });
        DB::statement("ALTER TABLE absensi_petugas ADD CONSTRAINT absensi_sumber_masuk_check CHECK (sumber_masuk IN ('online', 'offline'))");
        DB::statement("ALTER TABLE absensi_petugas ADD CONSTRAINT absensi_sumber_pulang_check CHECK (sumber_pulang IN ('online', 'offline'))");
        DB::statement("ALTER TABLE absensi_petugas ADD CONSTRAINT absensi_status_check CHECK (status IN ('masuk', 'selesai', 'perlu_tinjauan'))");
        DB::statement('ALTER TABLE absensi_petugas ADD CONSTRAINT absensi_waktu_check CHECK (waktu_pulang IS NULL OR waktu_pulang >= waktu_masuk)');
        DB::statement('ALTER TABLE absensi_petugas ADD CONSTRAINT absensi_pulang_lengkap_check CHECK ((waktu_pulang IS NULL) = (sumber_pulang IS NULL))');
    }

    public function down(): void
    {
        Schema::dropIfExists('absensi_petugas');
    }
};
