<?php

namespace Database\Seeders;

use App\Models\Rol;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $adminRole = Rol::firstOrCreate(['nombre' => 'Administrador']);
        Rol::firstOrCreate(['nombre' => 'Doctor']);
        Rol::firstOrCreate(['nombre' => 'Paciente']);

        $adminEmail = config('app.admin_email');
        $adminPassword = config('app.admin_password');

        if (! $adminEmail || ! $adminPassword) {
            throw new \RuntimeException('ADMIN_EMAIL y ADMIN_PASSWORD deben estar configurados en .env');
        }

        User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'codigo_usuario' => 'ADM-001',
                'password' => Hash::make($adminPassword),
                'rol_id' => $adminRole->id,
            ]
        );
    }
}
