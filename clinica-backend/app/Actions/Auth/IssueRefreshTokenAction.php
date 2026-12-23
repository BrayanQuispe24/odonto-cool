<?php

namespace App\Actions\Auth;

use App\Models\RefreshToken;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Cookie as SymfonyCookie;

class IssueRefreshTokenAction
{
    public const COOKIE_NAME = 'refresh_token';

    public function execute(
        User $user,
        string $clientType = 'web',
        ?string $deviceName = null,
        ?string $familyId = null,
        ?CarbonInterface $expiresAt = null,
    ): array {
        $normalizedClientType = $clientType === 'mobile' ? 'mobile' : 'web';
        $ttlMinutes = (int) config("sanctum.refresh_expiration.{$normalizedClientType}", 1440);
        $plainToken = bin2hex(random_bytes(32));
        $effectiveExpiresAt = $expiresAt ?? now()->addMinutes($ttlMinutes);

        $model = RefreshToken::create([
            'user_id' => $user->id,
            'family_id' => $familyId ?? (string) Str::uuid(),
            'token_hash' => hash('sha256', $plainToken),
            'client_type' => $normalizedClientType,
            'device_name' => $deviceName,
            'expires_at' => $effectiveExpiresAt,
        ]);

        $remainingMinutes = max(1, (int) now()->diffInMinutes($effectiveExpiresAt, false));

        return [
            'plain_token' => $plainToken,
            'model' => $model,
            'ttl_minutes' => $remainingMinutes,
        ];
    }

    public static function makeCookie(string $plainToken, int $minutes): SymfonyCookie
    {
        return Cookie::make(
            name: self::COOKIE_NAME,
            value: $plainToken,
            minutes: $minutes,
            path: '/api',
            domain: null,
            secure: app()->environment('production'),
            httpOnly: true,
            raw: false,
            sameSite: 'lax',
        );
    }

    public static function forgetCookie(): SymfonyCookie
    {
        return Cookie::forget(
            name: self::COOKIE_NAME,
            path: '/api',
            domain: null,
        );
    }
}
