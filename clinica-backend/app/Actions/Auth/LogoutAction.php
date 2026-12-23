<?php

namespace App\Actions\Auth;

use Illuminate\Support\Facades\Auth;

class LogoutAction
{
    public function __construct(
        private readonly RevokeRefreshTokenAction $revokeRefreshToken,
    ) {}

    public function execute(?string $refreshToken = null): array
    {
        $usuario = Auth::user();
        $usuario?->currentAccessToken()?->delete();
        $this->revokeRefreshToken->revokeByPlainToken($refreshToken);

        return [
            'message' => 'Usuario desconectado correctamente',
            'status' => 200
        ];
    }
}
