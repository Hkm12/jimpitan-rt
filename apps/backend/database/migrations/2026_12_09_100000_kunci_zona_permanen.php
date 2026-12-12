<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kunci Zona Permanen (rancangan 2026-12-09) — semua ADITIF:
 *  - petugas.zona_id: penempatan zona permanen petugas (sumber otoritatif kunci pencatatan).
 *    Di-backfill dari zona jadwal tugas TIDAK dibatalkan dengan tanggal_tugas paling baru
 *    per petugas — semantik yang sama dengan ZonaSaya::zonaPetugas() (status tugas bukan
 *    "dibatalkan"; jadwalnya pun bukan "dibatalkan"). Petugas tanpa jadwal tetap null.
 *  - zona.ketua_petugas_id: ketua zona permanen (satu petugas per zona, ditetapkan Admin).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('petugas', function (Blueprint $table) {
            $table->foreignUuid('zona_id')->nullable()->index()->constrained('zona');
        });

        Schema::table('zona', function (Blueprint $table) {
            $table->foreignUuid('ketua_petugas_id')->nullable()->constrained('petugas');
        });

        // Backfill penempatan permanen dari jadwal terbaru tiap petugas.
        DB::statement(<<<'SQL'
            UPDATE petugas p
            SET zona_id = terbaru.zona_id
            FROM (
                SELECT DISTINCT ON (tp.petugas_id) tp.petugas_id, jp.zona_id
                FROM tugas_petugas tp
                JOIN jadwal_petugas jp ON jp.id = tp.jadwal_id
                WHERE tp.status <> 'dibatalkan'
                  AND jp.status <> 'dibatalkan'
                ORDER BY tp.petugas_id, jp.tanggal_tugas DESC
            ) terbaru
            WHERE terbaru.petugas_id = p.id
              AND terbaru.zona_id IS NOT NULL
            SQL);
    }

    public function down(): void
    {
        Schema::table('zona', function (Blueprint $table) {
            $table->dropConstrainedForeignId('ketua_petugas_id');
        });

        Schema::table('petugas', function (Blueprint $table) {
            $table->dropConstrainedForeignId('zona_id');
        });
    }
};
