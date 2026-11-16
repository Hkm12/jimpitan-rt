<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Denda petugas yang tidak hadir (K-37): satu denda per jadwal tanpa absensi.
 * Status: belum_dibayar → lunas (membuat kas masuk "Denda petugas") atau dibebaskan (alasan wajib).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('denda_petugas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('jadwal_id')->unique()->constrained('jadwal_petugas');
            $table->foreignUuid('petugas_id')->constrained('petugas');
            $table->foreignUuid('periode_id')->constrained('periode_jimpitan');
            $table->date('tanggal_tugas');
            $table->string('jenis', 20)->default('tidak_hadir');
            $table->bigInteger('nominal');
            $table->string('status', 15)->default('belum_dibayar');
            $table->foreignUuid('kas_id')->nullable()->unique()->constrained('kas_transaksi');
            $table->timestampTz('dibayar_at')->nullable();
            $table->foreignUuid('dibayar_dicatat_oleh')->nullable()->constrained('users');
            $table->timestampTz('dibebaskan_at')->nullable();
            $table->foreignUuid('dibebaskan_oleh')->nullable()->constrained('users');
            $table->text('alasan_bebas')->nullable();
            $table->timestampsTz();
            $table->index(['status', 'tanggal_tugas']);
            $table->index('petugas_id');
            $table->index('updated_at');
        });

        DB::unprepared(<<<'SQL'
            ALTER TABLE denda_petugas
                ADD CONSTRAINT denda_jenis_check CHECK (jenis IN ('tidak_hadir')),
                ADD CONSTRAINT denda_nominal_check CHECK (nominal > 0),
                ADD CONSTRAINT denda_status_check CHECK (status IN ('belum_dibayar', 'lunas', 'dibebaskan')),
                ADD CONSTRAINT denda_lunas_lengkap CHECK ((status = 'lunas') = (kas_id IS NOT NULL AND dibayar_at IS NOT NULL)),
                ADD CONSTRAINT denda_bebas_lengkap CHECK (
                    (status = 'dibebaskan') = (dibebaskan_at IS NOT NULL)
                    AND (status <> 'dibebaskan' OR nullif(btrim(alasan_bebas), '') IS NOT NULL)
                );

            -- Kas dapat bersumber dari pembayaran denda.
            ALTER TABLE kas_transaksi DROP CONSTRAINT kas_sumber_check,
                ADD CONSTRAINT kas_sumber_check CHECK (sumber IN ('jimpitan', 'manual', 'pembalikan', 'denda'));
        SQL);

        $sekarang = now();
        DB::table('kategori_kas')->insert([
            'id' => (string) Str::uuid7(), 'nama' => 'Denda petugas', 'jenis' => 'masuk', 'kode_sistem' => 'DENDA',
            'aktif' => true, 'created_at' => $sekarang, 'updated_at' => $sekarang,
        ]);

        // Denda tidak berlaku mundur: hanya jadwal mulai hari fitur ini dipasang (WIB).
        DB::table('pengaturan')->insertOrIgnore([
            'kunci' => 'denda.berlaku_mulai',
            'nilai' => json_encode(now(config('jimpitan.zona_waktu'))->toDateString()),
            'keterangan' => 'Tanggal jadwal pertama yang dapat dikenai denda tidak hadir.',
            'updated_at' => $sekarang,
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('denda_petugas');
        DB::table('kategori_kas')->where('kode_sistem', 'DENDA')->delete();
        DB::table('pengaturan')->whereIn('kunci', ['denda.berlaku_mulai', 'denda.tidak_hadir'])->delete();
        DB::unprepared("ALTER TABLE kas_transaksi DROP CONSTRAINT kas_sumber_check,
            ADD CONSTRAINT kas_sumber_check CHECK (sumber IN ('jimpitan', 'manual', 'pembalikan'))");
    }
};
