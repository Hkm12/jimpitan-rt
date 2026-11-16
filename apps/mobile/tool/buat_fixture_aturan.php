<?php
/**
 * Membuat fixture paritas AturanPencatatan dari kode backend (sumber kebenaran).
 * Jalankan dari apps/mobile:  php tool/buat_fixture_aturan.php > test/fixtures/paritas_aturan_pencatatan.json
 */
require __DIR__.'/../../backend/vendor/autoload.php';

use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Support\AturanPencatatan;

$kasus = [];
foreach ([0, 1500, 2000] as $tagihan) {
    foreach ([0, 500, 1500, 2000, 3000] as $diterima) {
        $kasus[] = ['jenis' => 'saran', 'tagihan' => $tagihan, 'diterima' => $diterima,
            'hasil' => AturanPencatatan::sarankanStatus($tagihan, $diterima)->value];
        foreach (StatusPencatatan::cases() as $status) {
            foreach (MetodeInput::cases() as $metode) {
                foreach ([null, '', '  ', 'Ada alasan'] as $catatan) {
                    $kasus[] = ['jenis' => 'periksa', 'status' => $status->value, 'tagihan' => $tagihan,
                        'diterima' => $diterima, 'metode' => $metode->value, 'catatan' => $catatan,
                        'galat' => (object) AturanPencatatan::periksa($status, $tagihan, $diterima, $metode, $catatan)];
                }
            }
        }
    }
}
echo json_encode($kasus, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), "\n";
