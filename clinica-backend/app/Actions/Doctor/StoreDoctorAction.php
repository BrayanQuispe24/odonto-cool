<?php

namespace App\Actions\Doctor;

use App\DTOs\Doctor\StoreDoctorDTO;
use App\Models\Doctor;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class StoreDoctorAction
{
    public function execute(StoreDoctorDTO $dto): Doctor
    {
        return DB::transaction(function () use ($dto) {
            $doctor = Doctor::create([
                'usuario_id' => $dto->usuario_id,
                'sucursal_id' => $dto->sucursal_id,
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'telefonos' => $dto->telefonos,
                'especialidades' => $dto->especialidades,
            ]);

            User::where('id', $dto->usuario_id)->update([
                'sucursal_id' => $dto->sucursal_id,
            ]);

            return $doctor->load(['usuario', 'sucursal']);
        });
    }
}
