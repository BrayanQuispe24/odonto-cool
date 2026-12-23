<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Doctor;
use App\Models\Paciente;
use App\Models\Rol;
use App\Models\Servicio;
use App\Models\Sucursal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BoletaManagementTest extends TestCase
{
    use RefreshDatabase;

    private function seedBoletaContext(string $citaEstado = 'finalizada'): array
    {
        $rolAdmin = Rol::create(['nombre' => 'Administrador']);
        $rolDoctor = Rol::create(['nombre' => 'Doctor']);

        $admin = User::factory()->create(['rol_id' => $rolAdmin->id]);
        $doctorUser = User::factory()->create(['rol_id' => $rolDoctor->id]);

        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'estado' => true,
        ]);

        $doctor = Doctor::create([
            'usuario_id' => $doctorUser->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
        ]);

        $paciente = Paciente::create([
            'codigo_paciente' => 'PAC-0001',
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Sofía',
            'apellido' => 'Rojas',
            'edad' => 30,
            'sexo' => 'F',
            'fecha_nacimiento' => '1996-05-10',
            'celular' => '70001122',
        ]);

        $servicio = Servicio::create([
            'codigo_servicio' => 'SRV-01',
            'nombre' => 'Limpieza Dental',
            'precio' => 150.00,
            'estado' => true,
        ]);

        $cita = Cita::create([
            'numero_cita' => 'CIT-0001',
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'paciente_id' => $paciente->id,
            'fecha' => '2026-12-28',
            'hora_inicio' => '09:00:00',
            'hora_fin' => '10:00:00',
            'estado' => $citaEstado,
        ]);

        return [$admin, $doctor, $paciente, $servicio, $cita];
    }

    public function test_rejects_boleta_when_cita_is_not_finalizada(): void
    {
        [$admin, $doctor, $paciente, $servicio, $cita] = $this->seedBoletaContext('pendiente');
        Sanctum::actingAs($admin);

        $this->postJson('/api/boletas', [
            'cita_id' => $cita->id,
            'paciente_id' => $paciente->id,
            'doctor_id' => $doctor->id,
            'monto_total' => 150,
            'detalles' => [
                [
                    'servicio_id' => $servicio->id,
                    'precio_unitario' => 150,
                ],
            ],
        ])->assertStatus(422);
    }

    public function test_creates_boleta_with_detalles_and_cuotas_for_finalizada_cita(): void
    {
        [$admin, $doctor, $paciente, $servicio, $cita] = $this->seedBoletaContext('finalizada');
        Sanctum::actingAs($admin);

        $this->postJson('/api/boletas', [
            'cita_id' => $cita->id,
            'paciente_id' => $paciente->id,
            'doctor_id' => $doctor->id,
            'monto_total' => 150,
            'tipo_pago' => 'cuotas',
            'cantidad_cuotas' => 2,
            'detalles' => [
                [
                    'servicio_id' => $servicio->id,
                    'descripcion' => 'Limpieza completa',
                    'precio_unitario' => 150,
                    'descuento' => 0,
                ],
            ],
            'cuotas' => [
                ['monto_cuota' => 75, 'fecha_pago' => '2026-12-28', 'estado' => 'pagado'],
            ],
        ])->assertStatus(201);

        $boleta = \App\Models\BoletaServicioPrestado::with(['detalles', 'cuotas'])->first();
        $this->assertNotNull($boleta);
        $this->assertCount(1, $boleta->detalles);
        $this->assertCount(2, $boleta->cuotas);
    }
}
