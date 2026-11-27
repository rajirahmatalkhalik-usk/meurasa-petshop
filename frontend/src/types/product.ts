/**
 * Tipe data produk, kategori, jenis hewan, dan permintaan penambahan master data.
 * Calon tabel database: products, categories, animals, category_requests, animal_requests.
 */

export type AnimalId = string

export type CategoryId = string

/** Data pengiriman: dipakai untuk estimasi ongkir, terpisah dari berat/ukuran yang ditampilkan. */
export interface ShipSpec { grams: number; l: number; w: number; h: number; simulated: boolean }

export interface Product {
  id: number; name: string; brand: string; animal: AnimalId; category: CategoryId
  price: number; compareAt?: number; stock: number; sold: number
  /** Berat/isi yang ditampilkan ke pembeli, mis. "2 kg", "250 ml", "isi 6". */
  weight: string
  /** Ukuran barang yang ditampilkan ke pembeli (opsional), mis. "45 × 35 × 55 cm". */
  size?: string
  ship: ShipSpec; createdAt: string; shopId: number; colorVariants?: boolean
  /** Semua gambar produk; elemen pertama = gambar utama (selalu sama dengan `image`). */
  images?: string[]
  image: string; description: string; status: 'aktif' | 'draf'; sku: string
}

export interface Category { id: string; name: string; status: 'aktif' | 'nonaktif' }

export interface Animal { id: string; name: string; image: string; blurb: string; status: 'aktif' | 'nonaktif' }

export type RequestStatus = 'menunggu' | 'ditinjau' | 'disetujui' | 'ditolak'

export interface CatRequest {
  id: number; sellerId: number; name: string; animal: string; reason: string; examples: string; note?: string; description?: string; image?: string
  status: 'menunggu' | 'ditinjau' | 'disetujui' | 'ditolak'; createdAt: string; adminNote?: string
}

export interface AnimalRequest {
  id: number; sellerId: number; name: string; altNames?: string; description: string; reason: string; examples: string; image?: string
  status: RequestStatus; createdAt: string; adminNote?: string
}
