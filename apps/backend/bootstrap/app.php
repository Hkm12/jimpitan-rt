<?php

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Exceptions\PenerjemahException;
use App\Core\Http\Middleware\PastikanAkunSiap;
use App\Core\Http\Middleware\PastikanPeran;
use App\Core\Http\Middleware\PastikanPerangkatAktif;
use App\Modules\Denda\Console\TerbitkanDendaCommand;
use App\Modules\Jadwal\Console\IngatkanTugasCommand;
use App\Modules\Jadwal\Console\TutupTugasCommand;
use App\Modules\Periode\Console\BuatPeriodeCommand;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withCommands([
        BuatPeriodeCommand::class,
        TerbitkanDendaCommand::class,
        TutupTugasCommand::class,
        IngatkanTugasCommand::class,
    ])
    ->withMiddleware(function (Middleware $middleware): void {
        // Web Admin memakai cookie sesi Sanctum dari domain yang sama (A-62).
        $middleware->statefulApi();

        $middleware->alias([
            'peran' => PastikanPeran::class,
            'akun.siap' => PastikanAkunSiap::class,
            'perangkat.aktif' => PastikanPerangkatAktif::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Semua error API memakai format { error: { kode, pesan, detail } }.
        $exceptions->render(function (Throwable $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return PenerjemahException::render($e);
            }

            return null;
        });

        $exceptions->dontReport([
            AturanBisnisException::class,
        ]);
    })->create();
