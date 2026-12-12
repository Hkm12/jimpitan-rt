<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Tutup otomatis tugas (paket Jadwalkan 1 Bulan, 2026-12-10) — SATU-SATUNYA migrasi
 * paket ini, dan memang terbukti perlu: kolom tugas_petugas.status dijaga constraint
 * CHECK di database (tugas_status_check, migrasi 2026-11-17) yang belum mengenal nilai
 * baru 'ditutup'. Tanpa migrasi ini status tutup otomatis tidak bisa disimpan sama
 * sekali (QueryException check violation). Migrasi hanya MELONGGARKAN constraint —
 * tidak mengubah kolom, tidak menyentuh data yang ada, dan down() mengembalikannya.
 *
 * Temuan ini dicatat di Audit-Jadwalkan-1-Bulan.md §D.1 sebagai pengecualian terhadap
 * aturan "tanpa migrasi" paket ini, sesuai instruksi: migrasi yang terbukti perlu
 * dilaporkan sebagai temuan.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE tugas_petugas DROP CONSTRAINT tugas_status_check');
        DB::statement("ALTER TABLE tugas_petugas ADD CONSTRAINT tugas_status_check CHECK (status IN ('berlangsung', 'diserahkan', 'diverifikasi', 'ditolak', 'dibatalkan', 'ditutup'))");
    }

    public function down(): void
    {
        // Aman selama belum ada tugas berstatus 'ditutup'; bila ada, turunkan dulu
        // statusnya secara manual sebelum rollback.
        DB::statement('ALTER TABLE tugas_petugas DROP CONSTRAINT tugas_status_check');
        DB::statement("ALTER TABLE tugas_petugas ADD CONSTRAINT tugas_status_check CHECK (status IN ('berlangsung', 'diserahkan', 'diverifikasi', 'ditolak', 'dibatalkan'))");
    }
};
