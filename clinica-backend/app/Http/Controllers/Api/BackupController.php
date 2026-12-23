<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;

class BackupController extends Controller
{
    private string $disk = 'local';
    private string $directory = 'backups';

    /**
     * Valida y resuelve una ruta segura dentro del directorio de respaldos.
     */
    private function resolveSafeBackupPath(string $filename, bool $allowSql = true): string
    {
        $clean = basename($filename);
        $pattern = $allowSql
            ? '/^backup_[a-zA-Z0-9_.-]+\.(sql|dump)$/'
            : '/^backup_[a-zA-Z0-9_.-]+\.dump$/';

        if ($clean !== $filename || !preg_match($pattern, $clean)) {
            abort(422, 'Nombre de archivo de respaldo inválido.');
        }

        return $this->directory . '/' . $clean;
    }

    /**
     * Obtiene la configuración de PostgreSQL desde config() (compatible con config:cache).
     *
     * @return array{host: string, port: string, username: string, database: string, password: string}
     */
    private function getDatabaseConfig(): array
    {
        $cfg = config('database.connections.pgsql', []);

        return [
            'host' => (string) ($cfg['host'] ?? '127.0.0.1'),
            'port' => (string) ($cfg['port'] ?? '5432'),
            'username' => (string) ($cfg['username'] ?? 'postgres'),
            'database' => (string) ($cfg['database'] ?? 'clinica_db'),
            'password' => (string) ($cfg['password'] ?? ''),
        ];
    }

    public function index()
    {
        $files = Storage::disk($this->disk)->files($this->directory);

        $backups = array_map(function ($file) {
            return [
                'filename' => basename($file),
                'size' => Storage::disk($this->disk)->size($file),
                'last_modified' => Storage::disk($this->disk)->lastModified($file),
            ];
        }, $files);

        $backups = array_filter($backups, function ($backup) {
            $ext = strtolower((string) pathinfo($backup['filename'], PATHINFO_EXTENSION));
            return in_array($ext, ['sql', 'dump'], true);
        });

        usort($backups, function ($a, $b) {
            return $b['last_modified'] <=> $a['last_modified'];
        });

        return response()->json(array_values($backups));
    }

    public function store()
    {
        if (!Storage::disk($this->disk)->exists($this->directory)) {
            Storage::disk($this->disk)->makeDirectory($this->directory);
        }

        $filename = 'backup_' . date('Y-m-d_His') . '.dump';
        $path = Storage::disk($this->disk)->path($this->directory . '/' . $filename);
        $db = $this->getDatabaseConfig();

        try {
            $result = Process::timeout(300)
                ->env(['PGPASSWORD' => $db['password']])
                ->run([
                    'pg_dump',
                    '-h', $db['host'],
                    '-p', $db['port'],
                    '-U', $db['username'],
                    '-F', 'c',
                    '-f', $path,
                    $db['database'],
                ]);

            if ($result->successful()) {
                return response()->json([
                    'message' => 'Backup generado correctamente.',
                    'filename' => $filename,
                ]);
            }

            Log::error('Backup failed: ' . $result->errorOutput());

            return response()->json([
                'message' => 'Error al generar el backup.',
            ], 500);
        } catch (\Throwable $e) {
            Log::error('Backup exception: ' . $e->getMessage());

            return response()->json([
                'message' => 'Error al generar el backup.',
            ], 500);
        }
    }

    public function restore(Request $request)
    {
        $request->validate([
            'filename' => 'required|string|max:255',
        ]);

        // Solo permitimos restaurar formato custom (.dump) con pg_restore para evitar meta-comandos (\!) de psql
        $relativePath = $this->resolveSafeBackupPath((string) $request->input('filename'), false);

        if (!Storage::disk($this->disk)->exists($relativePath)) {
            return response()->json(['message' => 'El archivo de backup no existe.'], 404);
        }

        $path = Storage::disk($this->disk)->path($relativePath);
        $db = $this->getDatabaseConfig();

        try {
            $result = Process::timeout(300)
                ->env(['PGPASSWORD' => $db['password']])
                ->run([
                    'pg_restore',
                    '-h', $db['host'],
                    '-p', $db['port'],
                    '-U', $db['username'],
                    '-d', $db['database'],
                    '--clean',
                    '--if-exists',
                    $path,
                ]);

            if ($result->successful()) {
                return response()->json([
                    'message' => 'Backup restaurado correctamente.',
                ]);
            }

            Log::error('Restore failed: ' . $result->errorOutput());

            return response()->json([
                'message' => 'Error al restaurar el backup.',
            ], 500);
        } catch (\Throwable $e) {
            Log::error('Restore exception: ' . $e->getMessage());

            return response()->json([
                'message' => 'Error al restaurar el backup.',
            ], 500);
        }
    }

    public function download(string $filename)
    {
        $relativePath = $this->resolveSafeBackupPath($filename, true);

        if (!Storage::disk($this->disk)->exists($relativePath)) {
            return response()->json(['message' => 'Archivo no encontrado.'], 404);
        }

        return Storage::disk($this->disk)->download($relativePath);
    }

    public function destroy(string $filename)
    {
        $relativePath = $this->resolveSafeBackupPath($filename, true);

        if (!Storage::disk($this->disk)->exists($relativePath)) {
            return response()->json(['message' => 'Archivo no encontrado.'], 404);
        }

        Storage::disk($this->disk)->delete($relativePath);

        return response()->json(['message' => 'Backup eliminado correctamente.']);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'backup_file' => 'required|file|max:512000', // 500MB max
        ]);

        $file = $request->file('backup_file');
        $ext = strtolower((string) $file->getClientOriginalExtension());

        if ($ext !== 'dump') {
            return response()->json([
                'message' => 'El archivo debe tener extensión .dump (formato custom de pg_dump).',
            ], 422);
        }

        // Validar cabecera mágica 'PGDMP' de archivos custom de pg_dump
        $header = file_get_contents($file->getRealPath(), false, null, 0, 5);
        if ($header !== 'PGDMP') {
            return response()->json([
                'message' => 'El archivo no corresponde a un respaldo binario válido de PostgreSQL.',
            ], 422);
        }

        if (!Storage::disk($this->disk)->exists($this->directory)) {
            Storage::disk($this->disk)->makeDirectory($this->directory);
        }

        $filename = 'backup_uploaded_' . date('Y-m-d_His') . '.dump';
        $file->storeAs($this->directory, $filename, $this->disk);

        return response()->json([
            'message' => 'Respaldo cargado exitosamente',
            'filename' => $filename,
        ]);
    }
}
