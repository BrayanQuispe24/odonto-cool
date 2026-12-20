<?php

namespace App\Actions\Doctor;

use App\DTOs\Doctor\UpdateDoctorDTO;
use App\Models\Doctor;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class UpdateDoctorAction
{
    public function execute(Doctor $doctor, UpdateDoctorDTO $dto): Doctor
    {
        return DB::transaction(function () use ($doctor, $dto) {
            $payload = [
                'sucursal_id' => $dto->sucursal_id,
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'telefonos' => $dto->telefonos,
                'especialidades' => $dto->especialidades,
            ];

            if ($dto->usuario_id !== null) {
                $payload['usuario_id'] = $dto->usuario_id;
            }

            $doctor->update($payload);

            $targetUserId = $dto->usuario_id ?? $doctor->usuario_id;
            if ($targetUserId) {
                User::where('id', $targetUserId)->update([
                    'sucursal_id' => $dto->sucursal_id,
                ]);
            }

            return $doctor->fresh(['usuario', 'sucursal']);
        });
    }
}
