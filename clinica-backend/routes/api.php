<?php

use App\Http\Controllers\Api\AntecedenteController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BoletaServicioPrestadoController;
use App\Http\Controllers\Api\CitaController;
use App\Http\Controllers\Api\DienteController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DoctorController;
use App\Http\Controllers\Api\Modelo3DController;
use App\Http\Controllers\Api\PacienteController;
use App\Http\Controllers\Api\ReporteController;
use App\Http\Controllers\Api\RolController;
use App\Http\Controllers\Api\ServicioController;
use App\Http\Controllers\Api\SucursalController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ExpedienteController;
use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\ProformaController;
use App\Http\Controllers\Api\ConsejoController;
use App\Http\Controllers\Api\LandingSettingController;
use App\Http\Controllers\Api\LandingFaqController;
use App\Http\Controllers\Api\N8nIntegrationController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/refresh', [AuthController::class, 'refresh'])->middleware('throttle:refresh');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-reset');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');

// Public or CORS-enabled file stream for 3D GLB models
Route::get('/modelos-3d/{id}/file', [Modelo3DController::class, 'getFile']);

// Public endpoint for landing page to list active services
Route::get('/public/servicios', [ServicioController::class, 'publicIndex']);

// Public endpoint for landing page to list active consejos/articulos
Route::get('/public/consejos', [ConsejoController::class, 'index']);

// Public endpoint for landing page settings (Hero, Contacto, Visibilidad)
Route::get('/public/landing-settings', [LandingSettingController::class, 'index']);

// Public endpoint for FAQs
Route::get('/public/faqs', [LandingFaqController::class, 'index']);

// Public endpoint for featured doctors on landing page
Route::get('/public/doctores', [DoctorController::class, 'publicIndex']);

// Public endpoint for active branches on landing page
Route::get('/public/sucursales', [SucursalController::class, 'publicIndex']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/register', [AuthController::class, 'register']);

    Route::middleware('role:Doctor,Administrador')->group(function () {
        Route::get('/dashboard/doctor-stats', [DashboardController::class, 'doctorStats']);
        Route::get('/pacientes/{paciente}/antecedentes', [AntecedenteController::class, 'show']);
        Route::put('/pacientes/{paciente}/antecedentes', [AntecedenteController::class, 'update']);
    });

    Route::get('/me', [UserController::class, 'me']);
    Route::put('/me', [UserController::class, 'updateMe']);
    Route::post('/me/avatar', [UserController::class, 'uploadAvatar']);
    Route::delete('/me/avatar', [UserController::class, 'deleteAvatar']);
    Route::apiResource('users', UserController::class);
    Route::get('/roles', [RolController::class, 'index']);

    Route::apiResource('doctores', DoctorController::class);
    Route::post('/doctores/{doctore}/foto', [DoctorController::class, 'uploadFoto']);
    Route::delete('/doctores/{doctore}/foto', [DoctorController::class, 'deleteFoto']);

    Route::apiResource('pacientes', PacienteController::class);
    Route::get('/citas/disponibilidad', [CitaController::class, 'disponibilidad']);
    Route::apiResource('citas', CitaController::class);

    Route::apiResource('servicios', ServicioController::class);
    Route::apiResource('dientes', DienteController::class);

    Route::apiResource('boletas', BoletaServicioPrestadoController::class);
    Route::post('/boletas/{boleta}/cuotas', [BoletaServicioPrestadoController::class, 'storeCuota']);
    Route::put('/boletas/{boleta}/cuotas/{cuota}', [BoletaServicioPrestadoController::class, 'updateCuota']);
    Route::delete('/boletas/{boleta}/cuotas/{cuota}', [BoletaServicioPrestadoController::class, 'destroyCuota']);
    Route::post('/boletas/{boleta}/cuotas/{cuota}/pagar', [BoletaServicioPrestadoController::class, 'pagarCuota']);

    Route::apiResource('proformas', ProformaController::class);
    Route::put('/proformas/{proforma}/cambiar-estado', [ProformaController::class, 'cambiarEstado']);

    Route::apiResource('sucursales', SucursalController::class);
    Route::post('/sucursales/{sucursale}/asignar-doctor', [SucursalController::class, 'assignDoctor']);

    Route::apiResource('modelos-3d', Modelo3DController::class)->only(['index', 'store', 'destroy']);

    Route::get('/expedientes/{expediente}/file', [ExpedienteController::class, 'file']);
    Route::apiResource('expedientes', ExpedienteController::class);

    Route::get('/consejos', [ConsejoController::class, 'index']);

    // Rutas exclusivas para Administradores
    Route::middleware('role:Administrador')->group(function () {
        Route::get('/dashboard/admin-stats', [DashboardController::class, 'adminStats']);
        Route::get('/reportes/financiero', [ReporteController::class, 'financiero']);

        Route::put('/doctores/{id}/toggle-landing', [DoctorController::class, 'toggleLanding']);
        Route::put('/servicios/{id}/toggle-landing', [ServicioController::class, 'toggleLanding']);

        // Consejos (Articles/Tips) - Gestión
        Route::post('/consejos', [ConsejoController::class, 'store']);
        Route::put('/consejos/{id}', [ConsejoController::class, 'update']);
        Route::delete('/consejos/{id}', [ConsejoController::class, 'destroy']);

        // Configuración de Landing Page (Admin)
        Route::get('/landing-settings', [LandingSettingController::class, 'index']);
        Route::post('/landing-settings', [LandingSettingController::class, 'update']);
        Route::apiResource('landing-faqs', LandingFaqController::class);

        // Módulo de Backups
        Route::get('/backups', [BackupController::class, 'index']);
        Route::post('/backups/create', [BackupController::class, 'store']);
        Route::post('/backups/upload', [BackupController::class, 'upload']);
        Route::post('/backups/restore', [BackupController::class, 'restore']);
        Route::get('/backups/download/{filename}', [BackupController::class, 'download']);
        Route::delete('/backups/{filename}', [BackupController::class, 'destroy']);
    });
});

// Endpoints máquina-a-máquina para workflows de n8n
Route::prefix('n8n')
    ->middleware(['n8n.auth', 'throttle:60,1'])
    ->group(function () {
        Route::get('/sucursales', [N8nIntegrationController::class, 'sucursales']);
        Route::get('/doctores', [N8nIntegrationController::class, 'doctores']);
        Route::get('/servicios', [N8nIntegrationController::class, 'servicios']);
        Route::get('/disponibilidad', [N8nIntegrationController::class, 'disponibilidad']);
        Route::get('/pacientes/buscar', [N8nIntegrationController::class, 'buscarPaciente']);
        Route::post('/citas', [N8nIntegrationController::class, 'storeCita']);
    });
