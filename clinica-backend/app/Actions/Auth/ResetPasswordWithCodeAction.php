<?php

namespace App\Actions\Auth;

use App\Models\RefreshToken;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ResetPasswordWithCodeAction
{
    public function execute(string $email, string $code, string $newPassword): void
    {
        $normalizedEmail = strtolower(trim($email));
        $user = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'email' => 'No existe una cuenta registrada con ese correo electrónico.',
            ]);
        }

        $record = DB::table('password_reset_tokens')->where('email', $user->email)->first();

        if (!$record) {
            throw ValidationException::withMessages([
                'code' => 'No hay un código de recuperación activo. Solicita uno nuevo.',
            ]);
        }

        $expiresAt = Carbon::parse($record->created_at)->addMinutes(SendPasswordResetCodeAction::EXPIRES_IN_MINUTES);
        if ($expiresAt->isPast()) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();

            throw ValidationException::withMessages([
                'code' => 'El código de verificación ha expirado. Solicita uno nuevo.',
            ]);
        }

        if (!Hash::check($code, $record->token)) {
            throw ValidationException::withMessages([
                'code' => 'El código de verificación es incorrecto.',
            ]);
        }

        DB::transaction(function () use ($user, $newPassword) {
            $user->password = Hash::make($newPassword);
            $user->save();

            // Revocar sesiones/tokens previos por seguridad
            $user->tokens()->delete();
            RefreshToken::where('user_id', $user->id)
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
        });
    }
}
