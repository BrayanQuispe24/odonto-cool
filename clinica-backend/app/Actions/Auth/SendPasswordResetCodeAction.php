<?php

namespace App\Actions\Auth;

use App\Mail\PasswordResetCodeMail;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class SendPasswordResetCodeAction
{
    public const EXPIRES_IN_MINUTES = 15;

    public function execute(string $email): void
    {
        $normalizedEmail = strtolower(trim($email));
        $user = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'email' => 'No existe una cuenta registrada con ese correo electrónico.',
            ]);
        }

        $code = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($code),
                'created_at' => now(),
            ]
        );

        try {
            Mail::to($user->email)->send(
                new PasswordResetCodeMail($user, $code, self::EXPIRES_IN_MINUTES)
            );
        } catch (\Throwable $e) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();

            Log::error("Fallo al enviar código de recuperación a {$user->email}: " . $e->getMessage(), [
                'exception' => $e,
            ]);

            throw ValidationException::withMessages([
                'email' => 'No se pudo enviar el correo de recuperación. Verifica la dirección o intenta nuevamente más tarde.',
            ]);
        }
    }
}
