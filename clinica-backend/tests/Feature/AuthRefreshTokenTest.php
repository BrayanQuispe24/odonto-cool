<?php

namespace Tests\Feature;

use App\Actions\Auth\IssueRefreshTokenAction;
use App\Models\RefreshToken;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthRefreshTokenTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminUser(string $email = 'admin@odontocool.test', string $password = 'Secret123!'): User
    {
        $rol = Rol::firstOrCreate(['nombre' => 'Administrador']);

        return User::factory()->create([
            'email' => $email,
            'password' => Hash::make($password),
            'rol_id' => $rol->id,
        ]);
    }

    public function test_web_login_issues_access_token_and_httponly_refresh_cookie(): void
    {
        $user = $this->createAdminUser();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'Secret123!',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'token', 'usuario', 'token_type'])
            ->assertJsonMissingPath('refresh_token')
            ->assertCookie(IssueRefreshTokenAction::COOKIE_NAME);

        $cookie = $response->getCookie(IssueRefreshTokenAction::COOKIE_NAME, false);
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertDatabaseCount('refresh_tokens', 1);
    }

    public function test_mobile_login_returns_refresh_token_in_json_body(): void
    {
        $user = $this->createAdminUser();

        $response = $this->withHeader('X-Client-Type', 'mobile')
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'Secret123!',
                'device_name' => 'Pixel 9',
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'token', 'usuario', 'token_type', 'refresh_token'])
            ->assertCookieMissing(IssueRefreshTokenAction::COOKIE_NAME);

        $this->assertDatabaseHas('refresh_tokens', [
            'user_id' => $user->id,
            'client_type' => 'mobile',
            'device_name' => 'Pixel 9',
        ]);
    }

    public function test_refresh_rotates_token_and_issues_new_access_token(): void
    {
        $user = $this->createAdminUser();

        $loginResponse = $this->withHeader('X-Client-Type', 'mobile')
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'Secret123!',
            ]);

        $firstRefresh = $loginResponse->json('refresh_token');

        $refreshResponse = $this->postJson('/api/refresh', [
            'refresh_token' => $firstRefresh,
        ]);

        $refreshResponse->assertStatus(200)
            ->assertJsonStructure(['token', 'token_type', 'usuario', 'refresh_token']);

        $secondRefresh = $refreshResponse->json('refresh_token');
        $this->assertNotSame($firstRefresh, $secondRefresh);

        $oldRecord = RefreshToken::where('token_hash', hash('sha256', $firstRefresh))->first();
        $newRecord = RefreshToken::where('token_hash', hash('sha256', $secondRefresh))->first();

        $this->assertNotNull($oldRecord->used_at);
        $this->assertNull($newRecord->used_at);
        $this->assertSame($oldRecord->family_id, $newRecord->family_id);
    }

    public function test_web_refresh_works_with_cookie(): void
    {
        $user = $this->createAdminUser();

        $loginResponse = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'Secret123!',
        ]);

        $cookieValue = $loginResponse->getCookie(IssueRefreshTokenAction::COOKIE_NAME, false)->getValue();

        $refreshResponse = $this->withCredentials()
            ->withUnencryptedCookie(IssueRefreshTokenAction::COOKIE_NAME, $cookieValue)
            ->postJson('/api/refresh');

        $refreshResponse->assertStatus(200)
            ->assertJsonStructure(['token', 'token_type', 'usuario'])
            ->assertCookie(IssueRefreshTokenAction::COOKIE_NAME);

        $newAccessToken = $refreshResponse->json('token');
        $this->withHeader('Authorization', 'Bearer ' . $newAccessToken)
            ->getJson('/api/me')
            ->assertStatus(200);
    }

    public function test_reuse_detection_revokes_entire_token_family(): void
    {
        $user = $this->createAdminUser();

        $loginResponse = $this->withHeader('X-Client-Type', 'mobile')
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'Secret123!',
            ]);

        $firstRefresh = $loginResponse->json('refresh_token');

        $secondResponse = $this->postJson('/api/refresh', [
            'refresh_token' => $firstRefresh,
        ])->assertStatus(200);

        $secondRefresh = $secondResponse->json('refresh_token');

        // Attacker replays the already-rotated first refresh token
        $this->postJson('/api/refresh', [
            'refresh_token' => $firstRefresh,
        ])->assertStatus(401);

        // The legitimate second refresh token in the same family must now be revoked
        $this->postJson('/api/refresh', [
            'refresh_token' => $secondRefresh,
        ])->assertStatus(401);
    }

    public function test_expired_refresh_token_returns_401(): void
    {
        $user = $this->createAdminUser();
        $issued = app(IssueRefreshTokenAction::class)->execute(
            user: $user,
            clientType: 'mobile',
            expiresAt: now()->subMinute(),
        );

        $this->postJson('/api/refresh', [
            'refresh_token' => $issued['plain_token'],
        ])->assertStatus(401);
    }

    public function test_logout_revokes_access_token_and_refresh_token_family(): void
    {
        $user = $this->createAdminUser();

        $loginResponse = $this->withHeader('X-Client-Type', 'mobile')
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'Secret123!',
            ]);

        $accessToken = $loginResponse->json('token');
        $refreshToken = $loginResponse->json('refresh_token');

        $this->withHeader('Authorization', 'Bearer ' . $accessToken)
            ->postJson('/api/logout', ['refresh_token' => $refreshToken])
            ->assertStatus(200);

        $this->postJson('/api/refresh', [
            'refresh_token' => $refreshToken,
        ])->assertStatus(401);

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_reset_password_revokes_all_access_and_refresh_tokens(): void
    {
        $user = $this->createAdminUser();

        $loginResponse = $this->withHeader('X-Client-Type', 'mobile')
            ->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'Secret123!',
            ]);

        $refreshToken = $loginResponse->json('refresh_token');

        DB::table('password_reset_tokens')->insert([
            'email' => $user->email,
            'token' => Hash::make('123456'),
            'created_at' => now(),
        ]);

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'code' => '123456',
            'password' => 'NewSecret123!',
            'password_confirmation' => 'NewSecret123!',
        ])->assertStatus(200);

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->postJson('/api/refresh', [
            'refresh_token' => $refreshToken,
        ])->assertStatus(401);
    }
}
