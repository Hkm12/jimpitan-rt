<?php

use Illuminate\Support\Facades\Route;

// Backend murni REST API. Web Admin (React) disajikan terpisah oleh Nginx di domain yang sama.
Route::get('/', fn () => response()->json([
    'aplikasi' => config('app.name'),
    'api' => url('/api/v1'),
]));
