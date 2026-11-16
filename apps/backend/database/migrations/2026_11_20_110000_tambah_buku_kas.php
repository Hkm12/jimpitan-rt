<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Buku kas terpisah (K-38): uang denda dicatat di buku "denda", bukan kas RT.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            ALTER TABLE kas_transaksi ADD COLUMN buku VARCHAR(10) NOT NULL DEFAULT 'kas_rt';

            -- Pindahkan data lama DULU (sebelum constraint dipasang): pembayaran denda yang sudah
            -- tercatat beserta pembaliknya masuk ke buku denda.
            -- Trigger pelindung dinonaktifkan HANYA untuk pemindahan buku ini (nilai lain tidak berubah),
            -- di dalam transaksi migrasi yang sama.
            ALTER TABLE kas_transaksi DISABLE TRIGGER kas_transaksi_lindungi_trg;
            UPDATE kas_transaksi SET buku = 'denda' WHERE sumber = 'denda';
            UPDATE kas_transaksi k SET buku = 'denda'
                FROM kas_transaksi asal WHERE k.membalik_transaksi_id = asal.id AND asal.sumber = 'denda';
            ALTER TABLE kas_transaksi ENABLE TRIGGER kas_transaksi_lindungi_trg;

            ALTER TABLE kas_transaksi
                ADD CONSTRAINT kas_buku_check CHECK (buku IN ('kas_rt', 'denda')),
                ADD CONSTRAINT kas_buku_sesuai_sumber CHECK (
                    (sumber <> 'denda' OR buku = 'denda') AND (sumber <> 'jimpitan' OR buku = 'kas_rt')
                );

            DROP INDEX IF EXISTS kas_transaksi_tanggal_idx;
            CREATE INDEX kas_transaksi_tanggal_idx ON kas_transaksi (buku, tanggal, jenis) WHERE status = 'diverifikasi';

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
                       OR NEW.buku <> OLD.buku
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

            DROP VIEW IF EXISTS v_saldo_kas;
            CREATE VIEW v_saldo_kas AS
            SELECT
                buku,
                coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'), 0) AS total_masuk,
                coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS total_keluar,
                coalesce(sum(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo
            FROM kas_transaksi
            WHERE status = 'diverifikasi'
            GROUP BY buku;
        SQL);
    }

    public function down(): void
    {
        DB::unprepared(<<<'SQL'
            DROP VIEW IF EXISTS v_saldo_kas;
            CREATE VIEW v_saldo_kas AS
            SELECT
                coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'), 0) AS total_masuk,
                coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS total_keluar,
                coalesce(sum(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo
            FROM kas_transaksi WHERE status = 'diverifikasi';
            DROP INDEX IF EXISTS kas_transaksi_tanggal_idx;
            CREATE INDEX kas_transaksi_tanggal_idx ON kas_transaksi (tanggal, jenis) WHERE status = 'diverifikasi';
            ALTER TABLE kas_transaksi DROP CONSTRAINT kas_buku_sesuai_sumber, DROP CONSTRAINT kas_buku_check;

            -- Kembalikan trigger versi sebelumnya (tanpa kolom buku) sebelum kolomnya dihapus.
            CREATE OR REPLACE FUNCTION kas_transaksi_lindungi() RETURNS trigger AS $$
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    IF OLD.status = 'diverifikasi' THEN
                        RAISE EXCEPTION 'Transaksi kas % sudah diverifikasi dan tidak boleh dihapus. Gunakan transaksi pembalik.', OLD.nomor;
                    END IF;
                    RETURN OLD;
                END IF;
                IF OLD.status = 'diverifikasi' THEN
                    IF NEW.status <> OLD.status OR NEW.nominal <> OLD.nominal OR NEW.jenis <> OLD.jenis
                       OR NEW.tanggal <> OLD.tanggal OR NEW.kategori_id <> OLD.kategori_id OR NEW.nomor <> OLD.nomor
                       OR NEW.sumber <> OLD.sumber OR NEW.keterangan <> OLD.keterangan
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

            ALTER TABLE kas_transaksi DROP COLUMN buku;
        SQL);
    }
};
