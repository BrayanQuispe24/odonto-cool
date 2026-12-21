<?php

namespace App\Http\Controllers\Api;

use App\Actions\Cita\StoreCitaAction;
use App\Actions\Servicio\ListServiciosAction;
use App\DTOs\Cita\StoreCitaDTO;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cita\StoreCitaRequest;
use App\Http\Requests\N8n\BuscarPacienteN8nRequest;
use App\Http\Requests\N8n\DisponibilidadN8nRequest;
use App\Models\Doctor;
use App\Models\Paciente;
use App\Models\Sucursal;
use App\Services\CitaValidationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class N8nIntegrationController extends Controller
{
    public function sucursales(): JsonResponse
    {
        $sucursales = Sucursal::query()
            ->where('estado', true)
            ->orderBy('id', 'asc')
            ->get(['id', 'codigo_sucursal', 'nombre', 'ubicacion', 'telefono', 'horario_atencion']);

        return response()->json([
            'sucursales' => $sucursales,
        ], 200);
    }

    public function doctores(Request $request): JsonResponse
    {
        $sucursalId = $request->query('sucursal_id') ? (int) $request->query('sucursal_id') : null;
        $especialidad = $request->query('especialidad') ? trim((string) $request->query('especialidad')) : null;

        $doctores = Doctor::query()
            ->with(['sucursal:id,nombre,horario_atencion'])
            ->when($sucursalId, fn ($q) => $q->where('sucursal_id', $sucursalId))
            ->when($especialidad, fn ($q) => $q->whereJsonContains('especialidades', $especialidad))
            ->orderBy('nombre', 'asc')
            ->get(['id', 'sucursal_id', 'nombre', 'apellido', 'especialidades', 'bio_landing']);

        return response()->json([
            'doctores' => $doctores,
        ], 200);
    }

    public function servicios(Request $request, ListServiciosAction $action): JsonResponse
    {
        $categoria = $request->query('categoria') ? (string) $request->query('categoria') : null;

        $servicios = $action->execute($categoria, true);

        return response()->json([
            'servicios' => $servicios,
        ], 200);
    }

    public function disponibilidad(DisponibilidadN8nRequest $request, CitaValidationService $service): JsonResponse
    {
        $duracionMinutos = $request->validated('duracion_minutos')
            ? (int) $request->validated('duracion_minutos')
            : 60;

        $resultado = $service->getSlotsDisponibles(
            (int) $request->validated('doctor_id'),
            (int) $request->validated('sucursal_id'),
            (string) $request->validated('fecha'),
            $duracionMinutos
        );

        return response()->json($resultado, 200);
    }

    public function storeCita(StoreCitaRequest $request, StoreCitaAction $action): JsonResponse
    {
        $dto = StoreCitaDTO::fromRequest($request);
        $cita = $action->execute($dto);

        return response()->json([
            'message' => 'Cita médica registrada exitosamente',
            'cita' => $cita,
        ], 201);
    }

    public function buscarPaciente(BuscarPacienteN8nRequest $request): JsonResponse
    {
        $celularRaw = trim((string) $request->validated('celular'));
        $soloDigitos = preg_replace('/\D+/', '', $celularRaw) ?? '';

        $paciente = Paciente::query()
            ->where('celular', $celularRaw)
            ->when($soloDigitos !== '' && $soloDigitos !== $celularRaw, function ($q) use ($soloDigitos) {
                $q->orWhere('celular', $soloDigitos);
            })
            ->first(['id', 'codigo_paciente', 'sucursal_id', 'nombre', 'apellido']);

        if (!$paciente) {
            return response()->json([
                'encontrado' => false,
                'paciente' => null,
            ], 200);
        }

        return response()->json([
            'encontrado' => true,
            'paciente' => [
                'id' => $paciente->id,
                'codigo_paciente' => $paciente->codigo_paciente,
                'nombre_completo' => trim("{$paciente->nombre} {$paciente->apellido}"),
                'sucursal_id' => $paciente->sucursal_id,
            ],
        ], 200);
    }
}
