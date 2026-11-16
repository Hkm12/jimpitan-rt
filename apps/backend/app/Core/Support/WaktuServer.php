<?php

namespace App\Core\Support;

use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Sumber waktu resmi aplikasi (K-30) dan utilitas zona waktu WIB (A-01).
 */
final class WaktuServer
{
    public static function zona(): string
    {
        return (string) config('jimpitan.zona_waktu');
    }

    /** Waktu sekarang (UTC). */
    public static function sekarang(): CarbonImmutable
    {
        return CarbonImmutable::now('UTC');
    }

    /** Tanggal bisnis hari ini menurut WIB. */
    public static function hariIni(): CarbonImmutable
    {
        return CarbonImmutable::now(self::zona())->startOfDay();
    }

    /** Format ISO 8601 dalam WIB, mis. 2026-11-16T19:30:00+07:00. */
    public static function iso(?DateTimeInterface $waktu): ?string
    {
        if ($waktu === null) {
            return null;
        }

        return CarbonImmutable::instance($waktu)->setTimezone(self::zona())->toIso8601String();
    }

    public static function tanggal(?DateTimeInterface $waktu): ?string
    {
        return $waktu === null ? null : CarbonImmutable::instance($waktu)->format('Y-m-d');
    }

    /**
     * Status sinkronisasi NTP (R-13).
     *
     * @return bool|null null = pengecekan dinonaktifkan (JIMPITAN_CEK_NTP=false)
     */
    public static function statusNtp(): ?bool
    {
        if (! config('jimpitan.cek_ntp')) {
            return null;
        }

        return Cache::remember('jimpitan:ntp-sinkron', 60, function (): bool {
            try {
                $hasil = Process::timeout(3)->run(['timedatectl', 'show', '--property=NTPSynchronized', '--value']);

                return $hasil->successful() && trim($hasil->output()) === 'yes';
            } catch (Throwable) {
                return false;
            }
        });
    }
}
