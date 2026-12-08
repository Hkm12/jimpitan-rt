<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Fitur rekap & setor per regu (desain terkunci 2026-12-08) — semua ADITIF:
 *  - serahan_regu: catatan penyerahan bersama satu regu (siapa menekan tombol Serahkan,
 *    total gabungan saat itu, dan foto dokumentasi opsional).
 *  - absensi_petugas.konfirmasi_manual_*: konfirmasi kehadiran manual oleh bendahara/admin
 *    untuk petugas yang hadir tetapi tidak menarik satu rumah pun malam itu.
 *  - pencatatan_jimpitan.dibatalkan_via: membedakan pembatalan oleh Admin vs oleh petugas sendiri.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('serahan_regu', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->date('tanggal_tugas');
            $table->foreignUuid('zona_id')->nullable()->constrained('zona');
            $table->foreignUuid('diserahkan_oleh')->constrained('petugas');
            $table->integer('jumlah_tugas');
            $table->bigInteger('total_tercatat');
            $table->string('foto_path')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['periode_id', 'tanggal_tugas']);
        });

        Schema::table('absensi_petugas', function (Blueprint $table) {
            $table->timestampTz('konfirmasi_manual_at')->nullable();
            $table->foreignUuid('konfirmasi_manual_oleh')->nullable()->constrained('users');
            $table->string('konfirmasi_manual_catatan')->nullable();
        });

        Schema::table('pencatatan_jimpitan', function (Blueprint $table) {
            $table->string('dibatalkan_via')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pencatatan_jimpitan', fn (Blueprint $t) => $t->dropColumn('dibatalkan_via'));
        Schema::table('absensi_petugas', function (Blueprint $table) {
            $table->dropConstrainedForeignId('konfirmasi_manual_oleh');
            $table->dropColumn(['konfirmasi_manual_at', 'konfirmasi_manual_catatan']);
        });
        Schema::dropIfExists('serahan_regu');
    }
};
