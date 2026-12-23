<?php

namespace Tests\Feature;

use App\Models\Doctor;
use App\Models\Rol;
use App\Models\Sucursal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CitaManagementTest extends TestCase
{
    use RefreshDatabase;

    private function seedDoctorContext(): array
    {
        $rolAdmin = Rol::create(['nombre' => 'Administrador']);
        $rolDoctor = Rol::create(['nombre' => 'Doctor']);

        $admin = User::factory()->create(['rol_id' => $rolAdmin->id]);
        $doctorUser = User::factory()->create(['rol_id' => $rolDoctor->id]);

        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'horario_atencion' => '08:00 - 18:00',
            'estado' => true,
        ]);

        $doctorUser->update(['sucursal_id' => $sucursal->id]);

        $doctor = Doctor::create([
            'usuario_id' => $doctorUser->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
        ]);

        return [$admin, $doctorUser, $sucursal, $doctor];
    }

    public function test_rejects_cita_outside_sucursal_business_hours(): void
    {
        [, $doctorUser, $sucursal, $doctor] = $this->seedDoctorContext();
        Sanctum::actingAs($doctorUser);

        $this->postJson('/api/citas', [
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Luis Gómez',
            'fecha' => '2026-12-28',
            'hora_inicio' => '19:00',
            'hora_fin' => '20:00',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['hora_inicio']);
    }

    public function test_creates_cita_and_prevents_doctor_schedule_overlap(): void
    {
        [, $doctorUser, $sucursal, $doctor] = $this->seedDoctorContext();
        Sanctum::actingAs($doctorUser);

        $this->postJson('/api/citas', [
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Luis Gómez',
            'fecha' => '2026-12-28',
            'hora_inicio' => '10:00',
            'hora_fin' => '11:00',
        ])->assertStatus(201);

        // Traslape parcial (10:30 - 11:30) debe ser rechazado con 422
        $this->postJson('/api/citas', [
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Ana Torres',
            'fecha' => '2026-12-28',
            'hora_inicio' => '10:30',
            'hora_fin' => '11:30',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['hora_inicio']);

        // Horario contiguo sin traslape (11:00 - 12:00) debe permitirse
        $this->postJson('/api/citas', [
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Ana Torres',
            'fecha' => '2026-12-28',
            'hora_inicio' => '11:00',
            'hora_fin' => '12:00',
        ])->assertStatus(201);

        $this->assertDatabaseCount('citas', 2);
    }
}
