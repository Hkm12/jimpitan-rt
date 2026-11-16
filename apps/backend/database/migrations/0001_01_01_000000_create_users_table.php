<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Akun login untuk semua peran (K-02). Lihat docs/03-database.md §3.1.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('nama', 100);
            $table->string('username', 50);
            $table->string('email', 150)->nullable();
            $table->string('password');
            $table->string('peran', 20);
            $table->boolean('aktif')->default(true);
            $table->boolean('wajib_ganti_password')->default(true); // A-60
            $table->timestampTz('login_terakhir_at')->nullable();
            $table->rememberToken();
            $table->timestampsTz();
            $table->softDeletesTz();
        });

        DB::statement("ALTER TABLE users ADD CONSTRAINT users_peran_check CHECK (peran IN ('super_admin', 'petugas'))");
        DB::statement('CREATE UNIQUE INDEX users_username_unik ON users (lower(username)) WHERE deleted_at IS NULL');
        DB::statement('CREATE UNIQUE INDEX users_email_unik ON users (lower(email)) WHERE email IS NOT NULL AND deleted_at IS NULL');

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignUuid('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
