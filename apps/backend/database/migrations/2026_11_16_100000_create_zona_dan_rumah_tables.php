<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Data master rumah & zona (K-11, A-06, A-07, A-28). Lihat docs/03-database.md §3.2.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('zona', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('nama', 50);
            $table->text('keterangan')->nullable();
            $table->smallInteger('urutan')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();
        });
        DB::statement('CREATE UNIQUE INDEX zona_nama_unik ON zona (lower(nama)) WHERE deleted_at IS NULL');

        Schema::create('rumah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode_rumah', 20);
            $table->foreignUuid('zona_id')->nullable()->index()->constrained('zona');
            $table->string('alamat', 255);
            $table->string('nomor_rumah', 20)->nullable();
            $table->string('nama_kepala_keluarga', 100)->nullable(); // A-07: tanpa NIK/KK
            $table->string('no_hp', 20)->nullable();
            $table->bigInteger('nominal_default');                   // K-11, A-02
            $table->string('status_hunian', 20)->default('dihuni');  // A-28
            $table->text('catatan')->nullable();
            $table->timestampsTz();
            $table->softDeletesTz();
        });
        DB::statement('ALTER TABLE rumah ADD CONSTRAINT rumah_nominal_default_check CHECK (nominal_default >= 0)');
        DB::statement("ALTER TABLE rumah ADD CONSTRAINT rumah_status_hunian_check CHECK (status_hunian IN ('dihuni', 'kosong', 'tidak_aktif'))");
        DB::statement('CREATE UNIQUE INDEX rumah_kode_unik ON rumah (upper(kode_rumah)) WHERE deleted_at IS NULL');

        Schema::create('riwayat_nominal_rumah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rumah_id')->constrained('rumah');
            $table->bigInteger('nominal_lama')->nullable();
            $table->bigInteger('nominal_baru');
            $table->date('berlaku_mulai');
            $table->text('alasan')->nullable();
            $table->foreignUuid('diubah_oleh')->constrained('users');
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['rumah_id', 'created_at']);
        });
        DB::statement('ALTER TABLE riwayat_nominal_rumah ADD CONSTRAINT riwayat_nominal_baru_check CHECK (nominal_baru >= 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_nominal_rumah');
        Schema::dropIfExists('rumah');
        Schema::dropIfExists('zona');
    }
};
