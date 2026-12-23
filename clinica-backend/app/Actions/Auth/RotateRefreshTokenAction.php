<?php

namespace App\Actions\Auth;

use App\Models\RefreshToken;
use Illuminate\Support\Facades\DB;

class RotateRefreshTokenAction
{
    public function __construct(
        private readonly IssueRefreshTokenAction $issueRefreshToken,
    ) {}

    public function execute(string $plainToken): array
    {
        if (trim($plainToken) === '') {
            return [
                'status' => 401,
                'message' => 'Refresh token no proporcionado.',
            ];
        }

        $tokenHash = hash('sha256', $plainToken);
        $record = RefreshToken::where('token_hash', $tokenHash)->first();

        if (!$record) {
            return [
                'status' => 401,
                'message' => 'Refresh token inválido.',
            ];
        }

        // Reuse detection: if a rotated or revoked token is presented again, revoke the whole family.
        if ($record->used_at !== null || $record->revoked_at !== null) {
            RefreshToken::where('family_id', $record->family_id)
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            return [
                'status' => 401,
                'message' => 'Sesión revocada por seguridad. Inicia sesión nuevamente.',
            ];
        }

        if ($record->expires_at->isPast()) {
            $record->update(['revoked_at' => now()]);

            return [
                'status' => 401,
                'message' => 'El refresh token ha expirado.',
            ];
        }

        return DB::transaction(function () use ($record) {
            $record->update(['used_at' => now()]);

            $user = $record->user()->with(['rol', 'doctor'])->first();
            if (!$user) {
                return [
                    'status' => 401,
                    'message' => 'Usuario no encontrado.',
                ];
            }

            // Web keeps absolute 24h window from login; mobile extends on rotation.
            $nextExpiresAt = $record->client_type === 'web'
                ? $record->expires_at
                : null;

            $issued = $this->issueRefreshToken->execute(
                user: $user,
                clientType: $record->client_type,
                deviceName: $record->device_name,
                familyId: $record->family_id,
                expiresAt: $nextExpiresAt,
            );

            $accessToken = $user->createToken('auth_token')->plainTextToken;

            return [
                'status' => 200,
                'token' => $accessToken,
                'token_type' => 'Bearer',
                'refresh_token' => $issued['plain_token'],
                'ttl_minutes' => $issued['ttl_minutes'],
                'client_type' => $record->client_type,
                'usuario' => $user,
            ];
        });
    }
}
