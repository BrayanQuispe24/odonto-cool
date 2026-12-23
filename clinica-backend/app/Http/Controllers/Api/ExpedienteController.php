<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expediente;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class ExpedienteController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        Gate::authorize('viewAny', Expediente::class);

        $expedientes = Expediente::with('paciente')->orderBy('created_at', 'desc')->get();
        return response()->json($expedientes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        Gate::authorize('create', Expediente::class);

        $request->validate([
            'paciente_id' => 'required|exists:pacientes,id',
            'titulo' => 'required|string|max:255',
            'tipo_documento' => 'required|string|max:255',
            'descripcion' => 'nullable|string',
            'archivo' => 'required|file|mimes:pdf|max:10240', // max 10MB
        ]);

        if (!$request->hasFile('archivo')) {
            return response()->json(['message' => 'No file uploaded'], 400);
        }

        // Almacenar en disco privado ('local') para evitar acceso público directo sin autenticación
        $path = $request->file('archivo')->store('expedientes', 'local');

        $expediente = Expediente::create([
            'paciente_id' => $request->paciente_id,
            'titulo' => $request->titulo,
            'tipo_documento' => $request->tipo_documento,
            'descripcion' => $request->descripcion,
            'archivo_path' => $path,
        ]);

        return response()->json($expediente->load('paciente'), 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Expediente $expediente)
    {
        Gate::authorize('view', $expediente);

        return response()->json($expediente->load('paciente'));
    }

    /**
     * Stream the protected PDF file to authorized users.
     */
    public function file(Expediente $expediente)
    {
        Gate::authorize('view', $expediente);

        $disk = null;
        if (Storage::disk('local')->exists($expediente->archivo_path)) {
            $disk = 'local';
        } elseif (Storage::disk('public')->exists($expediente->archivo_path)) {
            $disk = 'public';
        }

        if ($disk === null) {
            abort(404, 'Archivo de expediente no encontrado.');
        }

        return response()->file(Storage::disk($disk)->path($expediente->archivo_path), [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . basename($expediente->archivo_path) . '"',
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Expediente $expediente)
    {
        Gate::authorize('delete', $expediente);

        if ($expediente->archivo_path) {
            if (Storage::disk('local')->exists($expediente->archivo_path)) {
                Storage::disk('local')->delete($expediente->archivo_path);
            }
            if (Storage::disk('public')->exists($expediente->archivo_path)) {
                Storage::disk('public')->delete($expediente->archivo_path);
            }
        }

        $expediente->delete();

        return response()->json(['message' => 'Expediente eliminado correctamente']);
    }
}
