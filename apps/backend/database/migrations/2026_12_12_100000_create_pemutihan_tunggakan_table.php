<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pemutihan tunggakan jimpitan bulanan (keputusan Ilham 2026-12-12).
     * Status lunas/kurang tetap hitungan dari pencatatan (PosisiBulanan);
     * tabel ini mencatat keputusan admin/bendahara menghapus kekurangan satu
     * bulan rumah: nominal, alasan, dan siapa yang memutihkan. Satu bulan
     * boleh diputihkan bertahap (beberapa baris), jadi tidak ada unique.
     */
    public function up(): void
    {
        Schema::create('pemutihan_tunggakan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rumah_id')->constrained('rumah');
            $table->smallInteger('tahun');
            $table->smallInteger('bulan');
            $table->bigInteger('nominal');
            $table->text('alasan');
            $table->foreignUuid('admin_id')->constrained('users');
            $table->timestampsTz();
            $table->index(['rumah_id', 'tahun', 'bulan']);
        });

        DB::unprepared(<<<'SQL'
            ALTER TABLE pemutihan_tunggakan
                ADD CONSTRAINT pemutihan_bulan_check CHECK (bulan BETWEEN 1 AND 12),
                ADD CONSTRAINT pemutihan_tahun_check CHECK (tahun BETWEEN 2000 AND 2100),
                ADD CONSTRAINT pemutihan_nominal_check CHECK (nominal > 0),
                ADD CONSTRAINT pemutihan_alasan_check CHECK (nullif(btrim(alasan), '') IS NOT NULL)
            SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('pemutihan_tunggakan');
    }
};
