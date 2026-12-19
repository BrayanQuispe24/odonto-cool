<?php

namespace App\Http\Controllers\Api;

use App\Actions\Auth\LoginAction;
use App\Actions\Auth\LogoutAction;
use App\Actions\Auth\RegisterAction;
use App\Actions\Auth\ResetPasswordWithCodeAction;
use App\Actions\Auth\SendPasswordResetCodeAction;
use App\DTOs\Auth\LoginDTO;
use App\DTOs\Auth\RegisterDTO;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordWithCodeRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, RegisterAction $action): JsonResponse
    {
        //primero la request lo vamos a transformar en un dto 
        $dto = RegisterDTO::fromRequest($request);
        //aca lo que estamos haciendo es llamar al policy de register pero para eso necesitamos pasarle la instancia del modelo y del dto
        Gate::authorize('register', [User::class, $dto]);
        $resultado = $action->execute($dto);

        if (isset($resultado['status']) && $resultado['status'] >= 400) {
            return response()->json([
                'message' => $resultado['message'] ?? 'No se pudo registrar el usuario',
            ], $resultado['status']);
        }

        return response()->json([
            'message' => 'Usuario registrado exitosamente',
            'usuario' => $resultado['usuario'],
            'token' => $resultado['token'],
            'token_type' => $resultado['token_type']
        ], 201);
    }

    public function login(LoginRequest $request, LoginAction $action): JsonResponse
    {
        $dto = LoginDTO::fromRequest($request);
        $resultado = $action->execute($dto);

        if (isset($resultado['status']) && $resultado['status'] >= 400) {
            return response()->json([
                'message' => $resultado['message'] ?? 'Credenciales incorrectas',
            ], $resultado['status']);
        }

        return response()->json([
            'message' => 'Inicio de sesion exitoso',
            'token' => $resultado['token'],
            'usuario' => $resultado['usuario'],
            'token_type' => $resultado['token_type']
        ], 200);
    }

    public function logout(LogoutAction $action): JsonResponse
    {
        Gate::authorize('logout', [User::class]);
        $resultado = $action->execute();
        return response()->json([
            'message' => $resultado['message']
        ], $resultado['status']);
    }

    public function forgotPassword(
        ForgotPasswordRequest $request,
        SendPasswordResetCodeAction $action
    ): JsonResponse {
        $action->execute($request->validated('email'));

        return response()->json([
            'message' => 'Se ha enviado un código de verificación a tu correo electrónico.',
        ], 200);
    }

    public function resetPassword(
        ResetPasswordWithCodeRequest $request,
        ResetPasswordWithCodeAction $action
    ): JsonResponse {
        $validated = $request->validated();
        $action->execute($validated['email'], $validated['code'], $validated['password']);

        return response()->json([
            'message' => 'Tu contraseña ha sido restablecida exitosamente.',
        ], 200);
    }
}
