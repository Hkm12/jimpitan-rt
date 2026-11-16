<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Token QR rumah (K-31, A-50, A-51, A-52).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('qr_rumah', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rumah_id')->constrained('rumah');
            $table->string('token', 64)->unique();
            $table->smallInteger('versi')->default(1);
            $table->string('status', 10)->default('aktif');
            $table->timestampTz('dicetak_at')->nullable();
            $table->timestampTz('dicabut_at')->nullable();
            $table->foreignUuid('dicabut_oleh')->nullable()->constrained('users');
            $table->text('alasan_cabut')->nullable();
            $table->foreignUuid('dibuat_oleh')->constrained('users');
            $table->timestampsTz();
        });

        DB::statement("ALTER TABLE qr_rumah ADD CONSTRAINT qr_rumah_status_check CHECK (status IN ('aktif', 'dicabut'))");
        DB::statement('ALTER TABLE qr_rumah ADD CONSTRAINT qr_rumah_token_panjang_check CHECK (char_length(token) >= 40)');
        DB::statement("ALTER TABLE qr_rumah ADD CONSTRAINT qr_rumah_dicabut_check CHECK ((status = 'dicabut') = (dicabut_at IS NOT NULL))");
        // A-51: maksimal satu QR aktif per rumah
        DB::statement("CREATE UNIQUE INDEX qr_rumah_satu_aktif ON qr_rumah (rumah_id) WHERE status = 'aktif'");
    }

    public function down(): void
    {
        Schema::dropIfExists('qr_rumah');
    }
};
