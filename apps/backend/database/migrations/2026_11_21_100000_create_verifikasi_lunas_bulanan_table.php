<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pengesahan admin atas status lunas jimpitan bulanan per rumah.
     * Status lunasnya sendiri adalah hitungan dari pencatatan mingguan (tidak disimpan);
     * tabel ini hanya mencatat keputusan admin: siapa dan kapan mengesahkan.
     */
    public function up(): void
    {
        Schema::create('verifikasi_lunas_bulanan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rumah_id')->constrained('rumah');
            $table->smallInteger('tahun');
            $table->smallInteger('bulan');
            $table->foreignUuid('admin_id')->constrained('users');
            $table->text('catatan')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->unique(['rumah_id', 'tahun', 'bulan']);
        });

        DB::unprepared(<<<'SQL'
            ALTER TABLE verifikasi_lunas_bulanan
                ADD CONSTRAINT verifikasi_lunas_bulan_check CHECK (bulan BETWEEN 1 AND 12),
                ADD CONSTRAINT verifikasi_lunas_tahun_check CHECK (tahun BETWEEN 2000 AND 2100)
            SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('verifikasi_lunas_bulanan');
    }
};
