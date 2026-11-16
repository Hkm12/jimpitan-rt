<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Periode mingguan, jadwal petugas, dan tugas (A-10..A-15, A-31).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('periode_jimpitan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode', 10)->unique();          // A-10: "2026-W47"
            $table->date('tanggal_mulai')->unique();       // Senin
            $table->date('tanggal_selesai');               // Minggu
            $table->string('status', 10)->default('dibuka');
            $table->foreignUuid('ditutup_oleh')->nullable()->constrained('users');
            $table->timestampTz('ditutup_at')->nullable();
            $table->timestampsTz();
        });
        DB::statement("ALTER TABLE periode_jimpitan ADD CONSTRAINT periode_status_check CHECK (status IN ('dibuka', 'ditutup'))");
        DB::statement('ALTER TABLE periode_jimpitan ADD CONSTRAINT periode_tanggal_check CHECK (tanggal_selesai >= tanggal_mulai)');
        DB::statement("ALTER TABLE periode_jimpitan ADD CONSTRAINT periode_ditutup_check CHECK ((status = 'ditutup') = (ditutup_at IS NOT NULL))");

        Schema::create('jadwal_petugas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->foreignUuid('petugas_id')->constrained('petugas');
            $table->date('tanggal_tugas');
            $table->time('jam_mulai')->nullable();
            $table->time('jam_selesai')->nullable();
            $table->foreignUuid('zona_id')->nullable()->constrained('zona');
            $table->string('status', 12)->default('terjadwal');
            $table->text('catatan')->nullable();
            $table->foreignUuid('dibuat_oleh')->constrained('users');
            $table->timestampsTz();
            $table->index(['petugas_id', 'tanggal_tugas']);
            $table->index('updated_at');
        });
        DB::statement("ALTER TABLE jadwal_petugas ADD CONSTRAINT jadwal_status_check CHECK (status IN ('terjadwal', 'dibatalkan'))");
        // Jadwal yang dibatalkan boleh dibuat ulang pada tanggal yang sama.
        DB::statement("CREATE UNIQUE INDEX jadwal_unik_terjadwal ON jadwal_petugas (periode_id, petugas_id, tanggal_tugas) WHERE status = 'terjadwal'");

        Schema::create('tugas_petugas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('jadwal_id')->unique()->constrained('jadwal_petugas');
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->foreignUuid('petugas_id')->constrained('petugas');
            $table->string('status', 12)->default('berlangsung');
            $table->integer('jumlah_rumah')->nullable();       // snapshot saat diserahkan
            $table->bigInteger('total_tercatat')->nullable();  // snapshot saat diserahkan
            $table->bigInteger('uang_diserahkan')->nullable(); // diklaim petugas
            $table->timestampTz('diserahkan_at')->nullable();
            $table->text('catatan_petugas')->nullable();
            $table->timestampsTz();
            $table->index('status');
            $table->index(['periode_id', 'petugas_id']);
            $table->index('updated_at');
        });
        DB::statement("ALTER TABLE tugas_petugas ADD CONSTRAINT tugas_status_check CHECK (status IN ('berlangsung', 'diserahkan', 'diverifikasi', 'ditolak', 'dibatalkan'))");
        DB::statement('ALTER TABLE tugas_petugas ADD CONSTRAINT tugas_nominal_check CHECK (coalesce(total_tercatat, 0) >= 0 AND coalesce(uang_diserahkan, 0) >= 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('tugas_petugas');
        Schema::dropIfExists('jadwal_petugas');
        Schema::dropIfExists('periode_jimpitan');
    }
};
