<?php

namespace App\Http\Requests\N8n;

use Illuminate\Foundation\Http\FormRequest;

class BuscarPacienteN8nRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'celular' => ['required', 'string', 'min:5', 'max:30'],
        ];
    }
}
