<?php

namespace App\Http\Controllers\Api;

use App\Actions\Auth\IssueRefreshTokenAction;
use App\Actions\Auth\LoginAction;
use App\Actions\Auth\LogoutAction;
use App\Actions\Auth\RegisterAction;
use App\Actions\Auth\ResetPasswordWithCodeAction;
use App\Actions\Auth\RotateRefreshTokenAction;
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
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, RegisterAction $action): JsonResponse
    {
        //primero la request lo vamos a transformar en un dto 
        $dto = RegisterDTO::fromRequest($request);
        Gate::authorize('auth.register', $dto);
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
        $clientType = $request->header('X-Client-Type') === 'mobile' ? 'mobile' : 'web';
        $deviceName = $request->input('device_name') ?: $request->userAgent();

        $dto = LoginDTO::fromRequest($request);
        $resultado = $action->execute($dto, $clientType, $deviceName);

        if (isset($resultado['status']) && $resultado['status'] >= 400) {
            return response()->json([
                'message' => $resultado['message'] ?? 'Credenciales incorrectas',
            ], $resultado['status']);
        }

        $payload = [
            'message' => 'Inicio de sesion exitoso',
            'token' => $resultado['token'],
            'usuario' => $resultado['usuario'],
            'token_type' => $resultado['token_type'],
        ];

        if ($clientType === 'mobile') {
            $payload['refresh_token'] = $resultado['refresh_token'];
            return response()->json($payload, 200);
        }

        return response()
            ->json($payload, 200)
            ->withCookie(IssueRefreshTokenAction::makeCookie(
                $resultado['refresh_token'],
                $resultado['ttl_minutes'],
            ));
    }

    public function refresh(Request $request, RotateRefreshTokenAction $action): JsonResponse
    {
        $plainRefreshToken = (string) (
            $request->cookie(IssueRefreshTokenAction::COOKIE_NAME)
            ?: $request->input('refresh_token', '')
        );

        $resultado = $action->execute($plainRefreshToken);

        if (($resultado['status'] ?? 500) >= 400) {
            return response()
                ->json(['message' => $resultado['message'] ?? 'No autorizado'], $resultado['status'])
                ->withCookie(IssueRefreshTokenAction::forgetCookie());
        }

        $payload = [
            'token' => $resultado['token'],
            'token_type' => $resultado['token_type'],
            'usuario' => $resultado['usuario'],
        ];

        if (($resultado['client_type'] ?? 'web') === 'mobile') {
            $payload['refresh_token'] = $resultado['refresh_token'];
            return response()->json($payload, 200);
        }

        return response()
            ->json($payload, 200)
            ->withCookie(IssueRefreshTokenAction::makeCookie(
                $resultado['refresh_token'],
                $resultado['ttl_minutes'],
            ));
    }

    public function logout(Request $request, LogoutAction $action): JsonResponse
    {
        Gate::authorize('auth.logout');
        $plainRefreshToken = $request->cookie(IssueRefreshTokenAction::COOKIE_NAME)
            ?: $request->input('refresh_token');

        $resultado = $action->execute(is_string($plainRefreshToken) ? $plainRefreshToken : null);

        return response()
            ->json(['message' => $resultado['message']], $resultado['status'])
            ->withCookie(IssueRefreshTokenAction::forgetCookie());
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
