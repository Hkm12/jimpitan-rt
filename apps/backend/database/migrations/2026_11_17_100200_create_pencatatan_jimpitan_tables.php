<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Pencatatan jimpitan per rumah per periode (K-12, K-13, A-20..A-28) dan log batch sinkronisasi.
 * Aturan inti juga ditegakkan oleh CHECK constraint & partial unique index (docs/03-database.md §4).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sync_batch', function (Blueprint $table) {
            $table->uuid('id')->primary();                  // batch_id dari perangkat
            $table->foreignUuid('perangkat_id')->constrained('perangkat');
            $table->foreignUuid('user_id')->constrained('users');
            $table->integer('jumlah_item')->default(0);
            $table->integer('jumlah_diterima')->default(0);
            $table->integer('jumlah_duplikat')->default(0);
            $table->integer('jumlah_konflik')->default(0);
            $table->integer('jumlah_ditolak')->default(0);
            $table->integer('jumlah_tunda')->default(0);
            $table->jsonb('ringkasan')->nullable();
            $table->timestampTz('diterima_at')->useCurrent();
        });

        Schema::create('pencatatan_jimpitan', function (Blueprint $table) {
            $table->uuid('id')->primary();                  // dibuat perangkat (idempotensi sync)
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->foreignUuid('rumah_id')->constrained('rumah');
            $table->foreignUuid('tugas_id')->constrained('tugas_petugas');
            $table->foreignUuid('petugas_id')->constrained('petugas');
            $table->bigInteger('nominal_tagihan');
            $table->bigInteger('nominal_diterima');
            $table->string('status', 20);
            $table->string('metode_input', 10);
            $table->foreignUuid('qr_rumah_id')->nullable()->constrained('qr_rumah');
            $table->text('catatan')->nullable();
            $table->timestampTz('dicatat_at_perangkat');
            $table->timestampTz('diterima_server_at')->useCurrent();
            $table->integer('versi')->default(1);
            $table->string('status_data', 12)->default('aktif');
            $table->foreignUuid('dibatalkan_oleh')->nullable()->constrained('users');
            $table->timestampTz('dibatalkan_at')->nullable();
            $table->text('alasan_batal')->nullable();
            $table->foreignUuid('perangkat_id')->nullable()->constrained('perangkat');
            $table->foreignUuid('sync_batch_id')->nullable()->constrained('sync_batch');
            $table->timestampsTz();

            $table->index('tugas_id');
            $table->index(['rumah_id', 'periode_id']);
            $table->index('updated_at');
        });

        DB::unprepared(<<<'SQL'
            ALTER TABLE pencatatan_jimpitan
                ADD CONSTRAINT pencatatan_nominal_check CHECK (nominal_tagihan >= 0 AND nominal_diterima >= 0),
                ADD CONSTRAINT pencatatan_status_check CHECK (status IN ('terkumpul', 'sebagian', 'belum_bayar', 'tidak_ada_penghuni')),
                ADD CONSTRAINT pencatatan_metode_check CHECK (metode_input IN ('scan_qr', 'manual')),
                ADD CONSTRAINT pencatatan_status_data_check CHECK (status_data IN ('aktif', 'konflik', 'dibatalkan')),
                -- A-21: status konsisten dengan nominal
                ADD CONSTRAINT pencatatan_status_nominal CHECK (
                    (status = 'terkumpul' AND nominal_diterima >= nominal_tagihan) OR
                    (status = 'sebagian' AND nominal_diterima > 0 AND nominal_diterima < nominal_tagihan) OR
                    (status IN ('belum_bayar', 'tidak_ada_penghuni') AND nominal_diterima = 0)
                ),
                -- A-23: catatan wajib bila input manual atau nominal berbeda dari tagihan
                ADD CONSTRAINT pencatatan_catatan_wajib CHECK (
                    nullif(btrim(catatan), '') IS NOT NULL
                    OR (metode_input = 'scan_qr'
                        AND (nominal_diterima = nominal_tagihan OR status IN ('belum_bayar', 'tidak_ada_penghuni')))
                ),
                ADD CONSTRAINT pencatatan_qr_sesuai_metode CHECK ((metode_input = 'scan_qr') = (qr_rumah_id IS NOT NULL)),
                ADD CONSTRAINT pencatatan_batal_lengkap CHECK ((status_data = 'dibatalkan') = (dibatalkan_at IS NOT NULL));

            -- A-24: hanya satu pencatatan aktif per rumah per periode
            CREATE UNIQUE INDEX pencatatan_unik_aktif ON pencatatan_jimpitan (periode_id, rumah_id) WHERE status_data = 'aktif';
            CREATE INDEX pencatatan_konflik_idx ON pencatatan_jimpitan (periode_id) WHERE status_data = 'konflik';
        SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('pencatatan_jimpitan');
        Schema::dropIfExists('sync_batch');
    }
};
