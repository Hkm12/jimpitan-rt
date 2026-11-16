<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Setoran gabungan per regu (K-35): beberapa tugas petugas dalam satu regu
 * (periode + tanggal + zona yang sama) diverifikasi sekaligus dengan SATU total uang
 * yang dihitung bendahara, dan menghasilkan SATU transaksi kas masuk.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('setoran_regu', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->date('tanggal_tugas');
            $table->foreignUuid('zona_id')->nullable()->constrained('zona');
            $table->foreignUuid('admin_id')->constrained('users');
            $table->integer('jumlah_tugas');
            $table->bigInteger('total_tercatat');
            $table->bigInteger('uang_diterima_admin');
            $table->text('catatan')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['periode_id', 'tanggal_tugas']);
        });
        DB::unprepared(<<<'SQL'
            ALTER TABLE setoran_regu
                ADD COLUMN selisih BIGINT GENERATED ALWAYS AS (uang_diterima_admin - total_tercatat) STORED,
                ADD CONSTRAINT setoran_nominal_check CHECK (total_tercatat >= 0 AND uang_diterima_admin >= 0 AND jumlah_tugas > 0),
                ADD CONSTRAINT setoran_selisih_dijelaskan CHECK (uang_diterima_admin = total_tercatat OR nullif(btrim(catatan), '') IS NOT NULL);
        SQL);

        // Verifikasi per tugas yang disetujui lewat setoran gabungan: uang dicatat di level setoran.
        Schema::table('verifikasi_tugas', function (Blueprint $table) {
            $table->foreignUuid('setoran_id')->nullable()->constrained('setoran_regu');
        });
        DB::unprepared(<<<'SQL'
            ALTER TABLE verifikasi_tugas
                DROP CONSTRAINT verifikasi_setuju_ada_uang,
                DROP CONSTRAINT verifikasi_selisih_dijelaskan,
                ADD CONSTRAINT verifikasi_setuju_ada_uang CHECK (
                    keputusan = 'ditolak' OR uang_diterima_admin IS NOT NULL OR setoran_id IS NOT NULL
                ),
                ADD CONSTRAINT verifikasi_selisih_dijelaskan CHECK (
                    keputusan = 'ditolak' OR setoran_id IS NOT NULL
                    OR uang_diterima_admin = total_tercatat OR nullif(btrim(catatan), '') IS NOT NULL
                ),
                ADD CONSTRAINT verifikasi_setoran_hanya_setuju CHECK (setoran_id IS NULL OR keputusan = 'disetujui');

            -- Selisih per tugas hanya bermakna bila uang dicatat per tugas; untuk setoran regu
            -- (dan tugas ditolak) selisih NULL — selisih regu ada di setoran_regu.selisih.
            ALTER TABLE verifikasi_tugas DROP COLUMN selisih;
            ALTER TABLE verifikasi_tugas ADD COLUMN selisih BIGINT GENERATED ALWAYS AS (
                CASE WHEN uang_diterima_admin IS NULL THEN NULL ELSE uang_diterima_admin - total_tercatat END
            ) STORED;
        SQL);

        // Kas jimpitan kini bisa berasal dari satu tugas ATAU satu setoran regu (tidak keduanya).
        Schema::table('kas_transaksi', function (Blueprint $table) {
            $table->foreignUuid('setoran_id')->nullable()->unique()->constrained('setoran_regu');
        });
        DB::unprepared(<<<'SQL'
            ALTER TABLE kas_transaksi
                DROP CONSTRAINT kas_jimpitan_tugas,
                ADD CONSTRAINT kas_jimpitan_sumber CHECK (
                    (sumber = 'jimpitan') = (tugas_id IS NOT NULL OR setoran_id IS NOT NULL)
                    AND NOT (tugas_id IS NOT NULL AND setoran_id IS NOT NULL)
                );

            CREATE OR REPLACE FUNCTION kas_transaksi_lindungi() RETURNS trigger AS $$
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    IF OLD.status = 'diverifikasi' THEN
                        RAISE EXCEPTION 'Transaksi kas % sudah diverifikasi dan tidak boleh dihapus. Gunakan transaksi pembalik.', OLD.nomor;
                    END IF;
                    RETURN OLD;
                END IF;

                IF OLD.status = 'diverifikasi' THEN
                    IF NEW.status <> OLD.status
                       OR NEW.nominal <> OLD.nominal
                       OR NEW.jenis <> OLD.jenis
                       OR NEW.tanggal <> OLD.tanggal
                       OR NEW.kategori_id <> OLD.kategori_id
                       OR NEW.nomor <> OLD.nomor
                       OR NEW.sumber <> OLD.sumber
                       OR NEW.keterangan <> OLD.keterangan
                       OR NEW.tugas_id IS DISTINCT FROM OLD.tugas_id
                       OR NEW.setoran_id IS DISTINCT FROM OLD.setoran_id
                       OR NEW.membalik_transaksi_id IS DISTINCT FROM OLD.membalik_transaksi_id THEN
                        RAISE EXCEPTION 'Transaksi kas % sudah diverifikasi dan tidak boleh diubah.', OLD.nomor;
                    END IF;
                END IF;

                IF OLD.status = 'dibatalkan' AND NEW.status <> 'dibatalkan' THEN
                    RAISE EXCEPTION 'Transaksi kas % sudah dibatalkan.', OLD.nomor;
                END IF;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;
        SQL);
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            ALTER TABLE verifikasi_tugas DROP COLUMN selisih;
            ALTER TABLE verifikasi_tugas ADD COLUMN selisih BIGINT GENERATED ALWAYS AS (coalesce(uang_diterima_admin, 0) - total_tercatat) STORED;
            ALTER TABLE kas_transaksi DROP CONSTRAINT kas_jimpitan_sumber,
                ADD CONSTRAINT kas_jimpitan_tugas CHECK ((sumber = 'jimpitan') = (tugas_id IS NOT NULL));
            ALTER TABLE verifikasi_tugas
                DROP CONSTRAINT verifikasi_setoran_hanya_setuju,
                DROP CONSTRAINT verifikasi_setuju_ada_uang,
                DROP CONSTRAINT verifikasi_selisih_dijelaskan,
                ADD CONSTRAINT verifikasi_setuju_ada_uang CHECK (keputusan = 'ditolak' OR uang_diterima_admin IS NOT NULL),
                ADD CONSTRAINT verifikasi_selisih_dijelaskan CHECK (
                    keputusan = 'ditolak' OR uang_diterima_admin = total_tercatat OR nullif(btrim(catatan), '') IS NOT NULL
                );
        SQL);
        Schema::table('kas_transaksi', fn (Blueprint $t) => $t->dropConstrainedForeignId('setoran_id'));
        Schema::table('verifikasi_tugas', fn (Blueprint $t) => $t->dropConstrainedForeignId('setoran_id'));
        Schema::dropIfExists('setoran_regu');
    }
};
