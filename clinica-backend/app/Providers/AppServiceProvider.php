<?php

namespace App\Providers;

use App\Policies\AuthPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(\App\Models\User::class, \App\Policies\UserPolicy::class);
        Gate::policy(\App\Models\BoletaServicioPrestado::class, \App\Policies\BoletaPolicy::class);
        Gate::policy(\App\Models\Proforma::class, \App\Policies\ProformaPolicy::class);
        Gate::policy(\App\Models\Expediente::class, \App\Policies\ExpedientePolicy::class);

        Gate::define('auth.register', [AuthPolicy::class, 'register']);
        Gate::define('auth.logout', [AuthPolicy::class, 'logout']);

        RateLimiter::for('login', function (Request $request) {
            $email = strtolower((string) $request->input('email'));
            return Limit::perMinute(5)->by($email . '|' . $request->ip());
        });

        RateLimiter::for('password-reset', function (Request $request) {
            $email = strtolower((string) $request->input('email'));
            return Limit::perMinute(5)->by($email . '|' . $request->ip());
        });

        RateLimiter::for('refresh', function (Request $request) {
            return Limit::perMinute(30)->by($request->ip());
        });

        if (config('app.env') === 'production') {
            \Illuminate\Support\Facades\URL::forceScheme('https');
        }
    }
}
