<?php

namespace App\Actions\Auth;

use App\DTOs\Auth\LoginDTO;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class LoginAction
{
    public function __construct() {}

    public function execute(LoginDTO $dto): array
    {
        //verificamos la existencia del usuario
        $usuario = User::where('email', '=', $dto->email)->first();
        if (!$usuario || !Hash::check($dto->password, $usuario->password)) {
            return [
                'message' => 'Credenciales incorrectas',
                'status' => 401
            ];
        }

        $usuario->load(['rol', 'doctor']);

        if ($usuario->rol && $usuario->rol->nombre === 'Doctor') {
            if (!$usuario->doctor) {
                return [
                    'message' => 'Tu cuenta aún no tiene un perfil de doctor asignado. Contacta al administrador.',
                    'status' => 403
                ];
            }

            $effectiveSucursalId = $usuario->sucursal_id ?: $usuario->doctor->sucursal_id;
            if (!$effectiveSucursalId) {
                return [
                    'message' => 'Tu cuenta aún no tiene una sucursal asignada. Contacta al administrador.',
                    'status' => 403
                ];
            }

            if (!$usuario->sucursal_id && $effectiveSucursalId) {
                $usuario->sucursal_id = $effectiveSucursalId;
            }
        }

        //creamos el token
        $token = $usuario->createToken('auth_token')->plainTextToken;
        return [
            'token' => $token,
            'usuario' => $usuario,
            'token_type' => 'Bearer'
        ];
    }
}
