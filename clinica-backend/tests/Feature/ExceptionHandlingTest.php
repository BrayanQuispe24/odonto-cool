<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ExceptionHandlingTest extends TestCase
{
    public function test_unhandled_api_exception_hides_internal_details_when_debug_is_disabled(): void
    {
        config(['app.debug' => false]);

        Route::get('/api/test-unhandled-exception', function () {
            throw new \RuntimeException('SQLSTATE[42P01]: Undefined table internal_secret_table');
        });

        $response = $this->getJson('/api/test-unhandled-exception');

        $response->assertStatus(500)
            ->assertExactJson([
                'message' => 'Ocurrió un error interno en el servidor.',
            ])
            ->assertJsonMissingPath('exception')
            ->assertJsonMissingPath('file')
            ->assertJsonMissingPath('line')
            ->assertJsonMissingPath('trace');
    }
}
