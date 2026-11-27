/**
 * Tambah/ubah/hapus produk dan stok (penjual & admin).
 * Endpoint: POST/PUT/DELETE /products, PATCH /products/:id/stock
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type Product } from '@/types'

export function createProductsActions({ call, run, toast }: ActionContext) {
  return {
    /** `p.id === 0` = produk baru. Mengembalikan pesan error atau null bila sukses. */
    async saveProduct(p: Product): Promise<string | null> {
      const body = { name: p.name, brand: p.brand, sku: p.sku, animal: p.animal, category: p.category, price: p.price, compareAt: p.compareAt, stock: p.stock,
        weight: p.weight, size: p.size, ship: p.ship, colorVariants: p.colorVariants ?? false, images: p.images ?? [], description: p.description, status: p.status }
      const r = await call(() => (p.id ? api.put(`/products/${p.id}`, body) : api.post('/products', body)))
      if (!r.ok) return r.error
      toast('Produk disimpan'); return null
    },
    deleteProduct(id: number) { return run(() => api.delete(`/products/${id}`), 'Produk dihapus') },
    async setStock(id: number, stock: number): Promise<boolean> { return run(() => api.patch(`/products/${id}/stock`, { stock: Math.max(0, Math.floor(stock)) })) },
  }
}
