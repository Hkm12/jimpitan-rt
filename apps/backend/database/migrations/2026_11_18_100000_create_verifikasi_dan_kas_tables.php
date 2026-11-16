<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Verifikasi tugas (K-14, A-31..A-33) dan buku kas (K-20, A-30, A-34..A-37).
 * Transaksi kas terverifikasi dilindungi trigger: tidak bisa dihapus/diubah.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('verifikasi_tugas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tugas_id')->constrained('tugas_petugas');
            $table->foreignUuid('admin_id')->constrained('users');
            $table->string('keputusan', 10);
            $table->bigInteger('total_tercatat');
            $table->bigInteger('uang_diserahkan');
            $table->bigInteger('uang_diterima_admin')->nullable();
            $table->text('catatan')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['tugas_id', 'created_at']);
        });
        DB::unprepared(<<<'SQL'
            ALTER TABLE verifikasi_tugas
                ADD COLUMN selisih BIGINT GENERATED ALWAYS AS (coalesce(uang_diterima_admin, 0) - total_tercatat) STORED,
                ADD CONSTRAINT verifikasi_keputusan_check CHECK (keputusan IN ('disetujui', 'ditolak')),
                ADD CONSTRAINT verifikasi_nominal_check CHECK (total_tercatat >= 0 AND uang_diserahkan >= 0 AND coalesce(uang_diterima_admin, 0) >= 0),
                ADD CONSTRAINT verifikasi_setuju_ada_uang CHECK (keputusan = 'ditolak' OR uang_diterima_admin IS NOT NULL),
                ADD CONSTRAINT verifikasi_tolak_ada_alasan CHECK (keputusan = 'disetujui' OR nullif(btrim(catatan), '') IS NOT NULL),
                ADD CONSTRAINT verifikasi_selisih_dijelaskan CHECK (
                    keputusan = 'ditolak' OR uang_diterima_admin = total_tercatat OR nullif(btrim(catatan), '') IS NOT NULL
                );
            CREATE UNIQUE INDEX verifikasi_tugas_satu_setuju ON verifikasi_tugas (tugas_id) WHERE keputusan = 'disetujui';
        SQL);

        Schema::create('kategori_kas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('nama', 60);
            $table->string('jenis', 6);
            $table->string('kode_sistem', 30)->nullable()->unique();
            $table->boolean('aktif')->default(true);
            $table->timestampsTz();
            $table->unique(['nama', 'jenis']);
        });
        DB::statement("ALTER TABLE kategori_kas ADD CONSTRAINT kategori_kas_jenis_check CHECK (jenis IN ('masuk', 'keluar'))");

        Schema::create('kas_transaksi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('nomor', 30)->unique();
            $table->date('tanggal');
            $table->string('jenis', 6);
            $table->foreignUuid('kategori_id')->constrained('kategori_kas');
            $table->bigInteger('nominal');
            $table->text('keterangan');
            $table->string('sumber', 12);
            $table->foreignUuid('tugas_id')->nullable()->unique()->constrained('tugas_petugas');
            $table->uuid('membalik_transaksi_id')->nullable()->unique();
            $table->string('status', 12)->default('draft');
            $table->string('lampiran_path', 255)->nullable();
            $table->foreignUuid('dibuat_oleh')->constrained('users');
            $table->foreignUuid('diverifikasi_oleh')->nullable()->constrained('users');
            $table->timestampTz('diverifikasi_at')->nullable();
            $table->foreignUuid('dibatalkan_oleh')->nullable()->constrained('users');
            $table->timestampTz('dibatalkan_at')->nullable();
            $table->text('alasan_batal')->nullable();
            $table->timestampsTz();
        });

        // FK ke tabel sendiri harus dibuat setelah primary key ada.
        Schema::table('kas_transaksi', function (Blueprint $table) {
            $table->foreign('membalik_transaksi_id')->references('id')->on('kas_transaksi');
        });

        DB::unprepared(<<<'SQL'
            ALTER TABLE kas_transaksi
                ADD CONSTRAINT kas_jenis_check CHECK (jenis IN ('masuk', 'keluar')),
                ADD CONSTRAINT kas_nominal_check CHECK (nominal > 0),
                ADD CONSTRAINT kas_sumber_check CHECK (sumber IN ('jimpitan', 'manual', 'pembalikan')),
                ADD CONSTRAINT kas_status_check CHECK (status IN ('draft', 'diverifikasi', 'dibatalkan')),
                ADD CONSTRAINT kas_jimpitan_tugas CHECK ((sumber = 'jimpitan') = (tugas_id IS NOT NULL)),
                ADD CONSTRAINT kas_pembalikan_asal CHECK ((sumber = 'pembalikan') = (membalik_transaksi_id IS NOT NULL)),
                ADD CONSTRAINT kas_verifikasi_lengkap CHECK ((status = 'diverifikasi') = (diverifikasi_at IS NOT NULL)),
                ADD CONSTRAINT kas_batal_lengkap CHECK ((status = 'dibatalkan') = (dibatalkan_at IS NOT NULL));

            CREATE INDEX kas_transaksi_tanggal_idx ON kas_transaksi (tanggal, jenis) WHERE status = 'diverifikasi';

            -- K-20 / A-35: transaksi terverifikasi tidak boleh dihapus atau diubah.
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

            CREATE TRIGGER kas_transaksi_lindungi_trg
                BEFORE UPDATE OR DELETE ON kas_transaksi
                FOR EACH ROW EXECUTE FUNCTION kas_transaksi_lindungi();

            -- A-36: saldo dihitung, tidak disimpan.
            CREATE OR REPLACE VIEW v_saldo_kas AS
            SELECT
                coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'), 0) AS total_masuk,
                coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS total_keluar,
                coalesce(sum(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo
            FROM kas_transaksi
            WHERE status = 'diverifikasi';
        SQL);

        // Kategori sistem (dipakai otomatis; tidak boleh dihapus) + contoh kategori umum.
        $sekarang = now();
        foreach ([
            ['Jimpitan', 'masuk', 'JIMPITAN'],
            ['Pembalikan (masuk)', 'masuk', 'PEMBALIKAN_MASUK'],
            ['Pembalikan (keluar)', 'keluar', 'PEMBALIKAN_KELUAR'],
            ['Sumbangan', 'masuk', null],
            ['Konsumsi ronda', 'keluar', null],
            ['Perlengkapan', 'keluar', null],
            ['Sosial / santunan', 'keluar', null],
        ] as [$nama, $jenis, $kode]) {
            DB::table('kategori_kas')->insert([
                'id' => (string) Str::uuid7(),
                'nama' => $nama, 'jenis' => $jenis, 'kode_sistem' => $kode, 'aktif' => true,
                'created_at' => $sekarang, 'updated_at' => $sekarang,
            ]);
        }
    }

    public function down(): void
    {
        DB::unprepared('DROP VIEW IF EXISTS v_saldo_kas');
        Schema::dropIfExists('kas_transaksi');
        DB::unprepared('DROP FUNCTION IF EXISTS kas_transaksi_lindungi()');
        Schema::dropIfExists('kategori_kas');
        Schema::dropIfExists('verifikasi_tugas');
    }
};
