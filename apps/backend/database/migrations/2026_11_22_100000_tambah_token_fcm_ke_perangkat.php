<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Token Firebase Cloud Messaging (FCM) per perangkat Android petugas, untuk notifikasi
 * tugas dari Admin. Diisi aplikasi lewat POST /mobile/notifikasi/token; kosong = perangkat
 * tidak menerima push (mis. Firebase belum dikonfigurasi atau izin notifikasi ditolak).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('perangkat', function (Blueprint $table) {
            $table->text('fcm_token')->nullable();
            $table->timestampTz('fcm_token_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('perangkat', function (Blueprint $table) {
            $table->dropColumn(['fcm_token', 'fcm_token_at']);
        });
    }
};
