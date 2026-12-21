<?php

namespace App\Http\Requests\N8n;

use Illuminate\Foundation\Http\FormRequest;

class DisponibilidadN8nRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'doctor_id' => ['required', 'integer', 'exists:doctores,id'],
            'sucursal_id' => ['required', 'integer', 'exists:sucursal,id'],
            'fecha' => ['required', 'date', 'date_format:Y-m-d'],
            'duracion_minutos' => ['nullable', 'integer', 'in:30,60'],
        ];
    }
}
