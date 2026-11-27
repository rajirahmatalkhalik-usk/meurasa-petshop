<?php

namespace Tests\Feature;

use Tests\TestCase;

class AuthTest extends TestCase
{
    public function test_health_memeriksa_koneksi_mongodb(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJsonPath('data.database', 'mongodb');
    }

    public function test_register_login_me_logout(): void
    {
        $res = $this->postJson('/api/auth/register', ['name' => 'Siti Aminah', 'email' => 'Siti@Example.com', 'phone' => '081234567890', 'password' => 'rahasia123'])
            ->assertCreated()->assertJsonPath('data.user.role', 'pembeli')->assertJsonMissingPath('data.user.password');
        $token = $res->json('data.token');

        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.email', 'siti@example.com');
        $this->postJson('/api/auth/login', ['email' => 'siti@example.com', 'password' => 'rahasia123'])->assertOk()->assertJsonStructure(['data' => ['token', 'user']]);

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_email_duplikat_dan_login_salah_ditolak(): void
    {
        $payload = ['name' => 'Siti Aminah', 'email' => 'siti@example.com', 'phone' => '081234567890', 'password' => 'rahasia123'];
        $this->postJson('/api/auth/register', $payload)->assertCreated();
        $this->postJson('/api/auth/register', $payload)->assertStatus(422)->assertJsonPath('success', false);
        $this->postJson('/api/auth/login', ['email' => 'siti@example.com', 'password' => 'salah'])->assertUnauthorized();
        $this->postJson('/api/auth/register', ['name' => 'A', 'email' => 'x', 'password' => '1'])->assertStatus(422)->assertJsonStructure(['errors']);
    }

    public function test_endpoint_terlindungi_butuh_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/orders')->assertUnauthorized();
        $this->getJson('/api/admin/users')->assertUnauthorized();
    }

    public function test_akun_nonaktif_tidak_bisa_masuk(): void
    {
        $u = $this->buyer();
        $u->status = 'nonaktif';
        $u->save();
        $this->postJson('/api/auth/login', ['email' => $u->email, 'password' => 'rahasia123'])->assertForbidden();
    }
}
