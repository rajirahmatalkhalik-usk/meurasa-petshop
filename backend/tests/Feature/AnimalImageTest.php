<?php

namespace Tests\Feature;

use App\Models\Animal;
use Tests\TestCase;

/** Admin dapat memberi, mengganti, dan menghapus gambar setiap jenis hewan (hanya unggahan lokal). */
class AnimalImageTest extends TestCase
{
    private const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    private const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2w==';

    public function test_admin_menambah_hewan_baru_dengan_gambar(): void
    {
        $this->loginAs($this->admin())->postJson('/api/animals', ['name' => 'Kura Kura', 'blurb' => 'Pakan & terrarium', 'image' => self::PNG])
            ->assertCreated()->assertJsonPath('data.image', self::PNG)->assertJsonPath('data.blurb', 'Pakan & terrarium');
    }

    public function test_admin_mengganti_dan_menghapus_gambar_hewan_yang_sudah_ada(): void
    {
        $admin = $this->admin();
        $id = $this->loginAs($admin)->postJson('/api/animals', ['name' => 'Landak Mini'])->assertCreated()->json('data.id');
        $this->assertSame('', Animal::lookup($id)->image);

        $this->loginAs($admin)->putJson("/api/animals/{$id}", ['name' => 'Landak Mini', 'image' => self::PNG])->assertOk();
        $this->assertSame(self::PNG, Animal::lookup($id)->image);

        // Tanpa field image: gambar tetap.
        $this->loginAs($admin)->putJson("/api/animals/{$id}", ['name' => 'Landak Mini'])->assertOk();
        $this->assertSame(self::PNG, Animal::lookup($id)->image);

        $this->loginAs($admin)->putJson("/api/animals/{$id}", ['name' => 'Landak Mini', 'image' => self::JPG])->assertOk();
        $this->assertSame(self::JPG, Animal::lookup($id)->image);

        $this->loginAs($admin)->putJson("/api/animals/{$id}", ['name' => 'Landak Mini', 'image' => null])->assertOk();
        $this->assertSame('', Animal::lookup($id)->image);
    }

    public function test_gambar_dari_layanan_luar_tidak_disimpan_dan_non_admin_ditolak(): void
    {
        $id = $this->loginAs($this->admin())->postJson('/api/animals', ['name' => 'Sugar Glider', 'image' => 'https://images.unsplash.com/photo-1'])
            ->assertCreated()->json('data.id');
        $this->assertSame('', Animal::lookup($id)->image);

        $this->loginAs($this->owner())->putJson("/api/animals/{$id}", ['name' => 'Sugar Glider', 'image' => self::PNG])->assertForbidden();
    }
}
