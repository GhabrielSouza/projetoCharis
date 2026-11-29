<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Em desenvolvimento, acusa lazy loading (N+1) e atributos fora do $fillable.
        Model::shouldBeStrict(! $this->app->isProduction());
    }
}
