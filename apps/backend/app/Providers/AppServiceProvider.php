<?php

namespace App\Providers;

use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Notifikasi\Services\PengirimFcm;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Pengirim push petugas (FCM). Diikat ke interface agar mudah diganti fake saat pengujian.
        $this->app->bind(PengirimPush::class, PengirimFcm::class);
    }

    public function boot(): void
    {
        // Tangkap lazy loading (N+1) & atribut yang dibuang diam-diam saat pengembangan & tes.
        Model::preventLazyLoading(! $this->app->isProduction());
        Model::preventSilentlyDiscardingAttributes(! $this->app->isProduction());

        // Kebijakan password (docs/04-keamanan-risiko.md §3.1).
        Password::defaults(fn () => Password::min((int) config('jimpitan.password_min'))->letters()->numbers());

        // R-20: batasi percobaan login per username + IP.
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute((int) config('jimpitan.login_maks_per_menit'))
            ->by(mb_strtolower((string) $request->input('username', $request->user()?->username)).'|'.$request->ip()));

        $this->aturParameterRute();
    }

    /**
     * Parameter rute berupa UUID; nilai lain langsung 404 (bukan error database).
     */
    private function aturParameterRute(): void
    {
        foreach (['pengguna', 'petugas', 'perangkat', 'zona', 'rumah', 'qr', 'periode', 'jadwal', 'tugas', 'absensi', 'pencatatan', 'kas', 'kategori', 'setoran', 'denda'] as $parameter) {
            Route::pattern($parameter, '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}');
        }

        // {pengguna} hanya untuk akun Super Admin.
        Route::bind('pengguna', fn (string $id) => User::query()
            ->where('peran', Peran::SuperAdmin->value)
            ->findOrFail($id));
    }
}
