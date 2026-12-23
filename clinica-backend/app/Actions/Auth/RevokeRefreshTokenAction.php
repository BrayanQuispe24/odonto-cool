<?php

namespace App\Actions\Auth;

use App\Models\RefreshToken;
use App\Models\User;

class RevokeRefreshTokenAction
{
    public function revokeByPlainToken(?string $plainToken): void
    {
        if (!$plainToken || trim($plainToken) === '') {
            return;
        }

        $record = RefreshToken::where('token_hash', hash('sha256', $plainToken))->first();
        if (!$record) {
            return;
        }

        RefreshToken::where('family_id', $record->family_id)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function revokeAllForUser(User $user): void
    {
        RefreshToken::where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }
}
