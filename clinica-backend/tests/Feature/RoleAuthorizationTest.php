<?php

namespace Tests\Feature;

use App\Models\Doctor;
use App\Models\Rol;
use App\Models\Sucursal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_requests_to_protected_routes_return_401(): void
    {
        $this->getJson('/api/me')->assertStatus(401);
        $this->getJson('/api/citas')->assertStatus(401);
        $this->getJson('/api/dashboard/admin-stats')->assertStatus(401);
    }

    public function test_doctor_cannot_access_admin_only_endpoints(): void
    {
        $rolDoctor = Rol::create(['nombre' => 'Doctor']);
        $sucursal = Sucursal::create([
            'codigo_sucursal' => 'SUC-01',
            'nombre' => 'Sede Central',
            'ubicacion' => 'Av. Principal 100',
            'estado' => true,
        ]);

        $doctorUser = User::factory()->create([
            'rol_id' => $rolDoctor->id,
            'sucursal_id' => $sucursal->id,
        ]);

        Doctor::create([
            'usuario_id' => $doctorUser->id,
            'sucursal_id' => $sucursal->id,
            'nombre' => 'Ana',
            'apellido' => 'Pérez',
        ]);

        Sanctum::actingAs($doctorUser);

        $this->getJson('/api/dashboard/admin-stats')->assertStatus(403);
        $this->getJson('/api/reportes/financiero')->assertStatus(403);
        $this->getJson('/api/backups')->assertStatus(403);

        // Doctor sí tiene acceso a sus estadísticas
        $this->getJson('/api/dashboard/doctor-stats')->assertStatus(200);
    }

    public function test_administrador_can_access_admin_endpoints(): void
    {
        $rolAdmin = Rol::create(['nombre' => 'Administrador']);
        $adminUser = User::factory()->create([
            'rol_id' => $rolAdmin->id,
        ]);

        Sanctum::actingAs($adminUser);

        $this->getJson('/api/dashboard/admin-stats')->assertStatus(200);
        $this->getJson('/api/reportes/financiero')->assertStatus(200);
    }

    public function test_other_role_cannot_access_doctor_or_admin_stats(): void
    {
        $rolRecepcion = Rol::create(['nombre' => 'Recepcionista']);
        $user = User::factory()->create([
            'rol_id' => $rolRecepcion->id,
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/dashboard/doctor-stats')->assertStatus(403);
        $this->getJson('/api/dashboard/admin-stats')->assertStatus(403);
    }
}
