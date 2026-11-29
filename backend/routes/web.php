<?php

use Illuminate\Support\Facades\Route;

// O back-end é apenas API. A interface fica no projeto Angular (../frontend).
Route::get('/', fn () => response()->json([
    'app' => config('app.name'),
    'api' => url('/api'),
]));
