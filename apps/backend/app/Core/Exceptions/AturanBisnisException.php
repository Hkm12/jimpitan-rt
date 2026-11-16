<?php

namespace App\Core\Exceptions;

use RuntimeException;

/**
 * Pelanggaran aturan bisnis yang harus ditampilkan ke klien dengan kode yang jelas.
 *
 * Contoh: throw new AturanBisnisException('ZONA_MASIH_DIPAKAI', 'Zona masih dipakai oleh rumah.');
 * Daftar kode umum ada di docs/05-api-konvensi.md §3.
 */
class AturanBisnisException extends RuntimeException
{
    /**
     * @param  array<string, mixed>|null  $detail
     */
    public function __construct(
        public readonly string $kode,
        string $pesan,
        public readonly int $status = 409,
        public readonly ?array $detail = null,
    ) {
        parent::__construct($pesan);
    }
}
