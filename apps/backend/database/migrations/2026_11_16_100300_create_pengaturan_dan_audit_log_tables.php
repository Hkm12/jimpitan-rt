<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Pengaturan key-value dan audit log append-only (NF-03).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengaturan', function (Blueprint $table) {
            $table->string('kunci', 60)->primary();
            $table->jsonb('nilai');
            $table->text('keterangan')->nullable();
            $table->foreignUuid('diubah_oleh')->nullable()->constrained('users');
            $table->timestampTz('updated_at')->useCurrent();
        });

        Schema::create('audit_log', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('user_id')->nullable()->constrained('users'); // NULL = sistem
            $table->string('aksi', 60);
            $table->string('entitas', 60)->nullable();
            $table->string('entitas_id', 64)->nullable();
            $table->jsonb('data_lama')->nullable();
            $table->jsonb('data_baru')->nullable();
            $table->ipAddress('ip')->nullable();
            $table->text('user_agent')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['entitas', 'entitas_id']);
            $table->index(['user_id', 'created_at']);
            $table->index('created_at');
        });

        // Audit log bersifat append-only: UPDATE/DELETE ditolak di level database.
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION audit_log_tolak_ubah() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'audit_log bersifat append-only dan tidak boleh diubah/dihapus.';
            END;
            $$ LANGUAGE plpgsql;

            CREATE TRIGGER audit_log_append_only_trg
                BEFORE UPDATE OR DELETE ON audit_log
                FOR EACH ROW EXECUTE FUNCTION audit_log_tolak_ubah();
        SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_log');
        DB::unprepared('DROP FUNCTION IF EXISTS audit_log_tolak_ubah()');
        Schema::dropIfExists('pengaturan');
    }
};
