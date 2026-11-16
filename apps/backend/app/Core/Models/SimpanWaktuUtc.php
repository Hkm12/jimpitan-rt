<?php

namespace App\Core\Models;

/**
 * Memastikan setiap nilai tanggal/waktu dikonversi ke UTC sebelum disimpan (A-01).
 *
 * Tanpa ini, Eloquent memformat waktu dengan "Y-m-d H:i:s" tanpa zona, sehingga waktu dari HP
 * seperti "19:00+07:00" tersimpan sebagai 19:00 UTC (bergeser 7 jam).
 */
trait SimpanWaktuUtc
{
    /**
     * @param  mixed  $value
     */
    public function fromDateTime($value): ?string
    {
        return empty($value) ? $value : $this->asDateTime($value)->utc()->format($this->getDateFormat());
    }
}
