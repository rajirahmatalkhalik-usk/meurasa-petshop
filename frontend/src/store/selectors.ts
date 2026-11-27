/**
 * SELECTOR — fungsi "baca data" turunan dari DB (tanpa mengubah apa pun).
 * Di backend, ini setara query GET (mis. GET /products/:id, rating rata-rata, dll.).
 */

import type { DB, Order } from '@/types'

export function createSelectors(db: DB) {
  const product = (id: number) => db.products.find((p) => p.id === id)
  const rating = (pid: number) => {
    const r = db.reviews.filter((x) => x.productId === pid && x.status === 'tampil')
    return { avg: r.length ? r.reduce((a, b) => a + b.rating, 0) / r.length : 0, count: r.length }
  }
  const orderTotal = (o: Order) => o.items.reduce((a, i) => a + i.price * i.qty, 0) + o.shipping - (o.discount ?? 0)
  const activeCats = db.categories.filter((c) => c.status === 'aktif')
  const activeAnimals = db.animals.filter((a) => a.status === 'aktif')
  const catName = (id: string) => db.categories.find((c) => c.id === id)?.name ?? id
  const animalName = (id: string) => db.animals.find((a) => a.id === id)?.name ?? id
  const shop = db.shops[0]
  const isOwner = (userId: number) => db.shops.some((s) => s.ownerId === userId)

  return { product, rating, orderTotal, activeCats, activeAnimals, catName, animalName, shop, isOwner }
}
