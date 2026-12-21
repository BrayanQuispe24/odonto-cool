<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyN8nApiKey
{
    /**
     * Valida la cabecera X-API-Key para peticiones máquina-a-máquina desde n8n.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $configuredKey = (string) config('services.n8n.api_key', '');
        $providedKey = (string) $request->header('X-API-Key', '');

        if ($configuredKey === '' || $providedKey === '' || !hash_equals($configuredKey, $providedKey)) {
            return response()->json([
                'message' => 'API Key inválida o no proporcionada.',
            ], 401);
        }

        return $next($request);
    }
}
