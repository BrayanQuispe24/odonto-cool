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
use Tests\TestCase;

class N8nIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private string $apiKey = 'test-n8n-secret-key-12345';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.n8n.api_key' => $this->apiKey]);
    }

    public function test_rechaza_peticiones_sin_api_key_o_con_api_key_invalida(): void
    {
        $this->getJson('/api/n8n/sucursales')->assertStatus(401);

        $this->withHeader('X-API-Key', 'clave-incorrecta')
            ->getJson('/api/n8n/sucursales')
            ->assertStatus(401);
    }

    public function test_lista_sucursales_doctores_y_servicios_activos(): void
    {
        $rol = Rol::create(['nombre' => 'Doctor']);
        $user = User::factory()->create(['rol_id' => $rol->id]);

        $sucursalActiva = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'telefono' => '70000001',
            'horario_atencion' => '08:00 - 12:00',
            'estado' => true,
        ]);

        Sucursal::create([
            'codigo_sucursal' => 'SUC-02',
            'nombre' => 'Sede Inactiva',
            'ubicacion' => 'Av. Secundaria 200',
            'estado' => false,
        ]);

        Doctor::create([
            'usuario_id' => $user->id,
            'sucursal_id' => $sucursalActiva->id,
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'especialidades' => ['Ortodoncia'],
        ]);

        Servicio::create([
            'codigo_servicio' => 'SRV-01',
            'nombre' => 'Limpieza Dental',
            'categoria' => 'Preventiva',
            'precio' => 150.00,
            'duracion_estimada_minutos' => 60,
            'estado' => true,
        ]);

        Servicio::create([
            'codigo_servicio' => 'SRV-02',
            'nombre' => 'Servicio Oculto',
            'categoria' => 'Preventiva',
            'precio' => 200.00,
            'estado' => false,
        ]);

        $headers = ['X-API-Key' => $this->apiKey];

        $this->withHeaders($headers)
            ->getJson('/api/n8n/sucursales')
            ->assertStatus(200)
            ->assertJsonCount(1, 'sucursales')
            ->assertJsonPath('sucursales.0.nombre', 'Sede Central');

        $this->withHeaders($headers)
            ->getJson('/api/n8n/doctores?sucursal_id=' . $sucursalActiva->id)
            ->assertStatus(200)
            ->assertJsonCount(1, 'doctores')
            ->assertJsonPath('doctores.0.nombre', 'Carlos');

        $this->withHeaders($headers)
            ->getJson('/api/n8n/servicios')
            ->assertStatus(200)
            ->assertJsonCount(1, 'servicios')
            ->assertJsonPath('servicios.0.nombre', 'Limpieza Dental');
    }

    public function test_calcula_slots_disponibles_de_60_minutos_sin_exponer_pii(): void
    {
        $rol = Rol::create(['nombre' => 'Doctor']);
        $user = User::factory()->create(['rol_id' => $rol->id]);

        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'horario_atencion' => '08:00 - 12:00',
            'estado' => true,
        ]);

        $doctor = Doctor::create([
            'usuario_id' => $user->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Ana',
            'apellido' => 'Gómez',
        ]);

        Cita::create([
            'numero_cita' => 'CIT-0001',
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Paciente Secreto',
            'fecha' => '2026-12-22',
            'hora_inicio' => '09:00:00',
            'hora_fin' => '10:00:00',
            'estado' => 'confirmada',
        ]);

        $response = $this->withHeader('X-API-Key', $this->apiKey)
            ->getJson("/api/n8n/disponibilidad?doctor_id={$doctor->id}&sucursal_id={$sucursal->id}&fecha=2026-12-22");

        $response->assertStatus(200)
            ->assertJsonPath('duracion_minutos', 60)
            ->assertJsonCount(3, 'slots_disponibles')
            ->assertJsonPath('slots_disponibles.0.hora_inicio', '08:00')
            ->assertJsonPath('slots_disponibles.1.hora_inicio', '10:00')
            ->assertJsonPath('slots_disponibles.2.hora_inicio', '11:00');

        $this->assertStringNotContainsString('Paciente Secreto', $response->getContent());
    }

    public function test_agenda_cita_y_valida_traslape_desde_n8n(): void
    {
        $rol = Rol::create(['nombre' => 'Doctor']);
        $user = User::factory()->create(['rol_id' => $rol->id]);

        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'horario_atencion' => '08:00 - 18:00',
            'estado' => true,
        ]);

        $doctor = Doctor::create([
            'usuario_id' => $user->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Luis',
            'apellido' => 'Rojas',
        ]);

        $payload = [
            'doctor_id' => $doctor->id,
            'sucursal_id' => $sucursal->id,
            'nombre_paciente_unregistered' => 'Juan Pérez',
            'fecha' => '2026-12-23',
            'hora_inicio' => '10:00',
            'hora_fin' => '11:00',
            'estado' => 'pendiente',
        ];

        $this->withHeader('X-API-Key', $this->apiKey)
            ->postJson('/api/n8n/citas', $payload)
            ->assertStatus(201)
            ->assertJsonPath('cita.nombre_paciente_unregistered', 'Juan Pérez');

        // Intentar agendar en el mismo horario debe fallar con 422
        $this->withHeader('X-API-Key', $this->apiKey)
            ->postJson('/api/n8n/citas', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['hora_inicio']);
    }

    public function test_busca_paciente_por_celular_sin_exponer_datos_sensibles(): void
    {
        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'estado' => true,
        ]);

        $paciente = Paciente::create([
            'codigo_paciente' => 'PAC-0001',
            'sucursal_id' => $sucursal->id,
            'nombre' => 'María',
            'apellido' => 'López',
            'edad' => 28,
            'sexo' => 'F',
            'fecha_nacimiento' => '1998-03-15',
            'celular' => '71234567',
            'domicilio_actual' => 'Dirección Privada 123',
        ]);

        $response = $this->withHeader('X-API-Key', $this->apiKey)
            ->getJson('/api/n8n/pacientes/buscar?celular=71234567');

        $response->assertStatus(200)
            ->assertJsonPath('encontrado', true)
            ->assertJsonPath('paciente.id', $paciente->id)
            ->assertJsonPath('paciente.nombre_completo', 'María López');

        $this->assertStringNotContainsString('Dirección Privada 123', $response->getContent());

        $this->withHeader('X-API-Key', $this->apiKey)
            ->getJson('/api/n8n/pacientes/buscar?celular=79999999')
            ->assertStatus(200)
            ->assertJsonPath('encontrado', false)
            ->assertJsonPath('paciente', null);
    }
}
