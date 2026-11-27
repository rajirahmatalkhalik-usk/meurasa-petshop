/**
 * Keranjang belanja dan wishlist.
 * Pembeli login: disimpan di MongoDB lewat /cart/* dan /wishlist/*. Tamu: hanya di memori (digabung saat login).
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type CartLine } from '@/types'

interface CartReply { lines: CartLine[]; adjusted?: boolean; stock?: number | null }

export function createCartActions({ db, user, patch, call, toast, product }: ActionContext) {
  const guest = !user
  const blocked = user && user.role !== 'pembeli'
  const deny = () => toast('Hanya akun pembeli yang dapat berbelanja.', 'err')
  /** Jalankan operasi keranjang di server lalu pakai `lines` dari balasannya (tanpa memuat ulang seluruh data). */
  const server = async (fn: () => Promise<CartReply>, okText?: string): Promise<boolean> => {
    const r = await call(fn, false)
    if (!r.ok) { toast(r.error, 'err'); return false }
    patch(() => ({ cart: r.data.lines }))
    if (r.data.adjusted) toast(`Jumlah disesuaikan dengan stok tersedia${r.data.stock != null ? ` (${r.data.stock})` : ''}.`, 'err')
    else if (okText) toast(okText)
    return true
  }

  return {
    /** Mengembalikan true bila produk benar-benar masuk keranjang (dipakai tombol "Beli" sebelum pindah halaman). */
    async addToCart(productId: number, qty = 1): Promise<boolean> {
      if (blocked) { deny(); return false }
      const p = product(productId); if (!p || p.stock <= 0) { toast('Stok produk habis.', 'err'); return false }
      if (!guest) return server(() => api.post<CartReply>('/cart/items', { productId, qty }), `${p.name} ditambahkan ke keranjang`)
      const ex0 = db.cart.find((c) => c.productId === productId)
      if ((ex0?.qty ?? 0) + qty > p.stock) toast(`Jumlah disesuaikan dengan stok tersedia (${p.stock}).`, 'err')
      patch((d) => {
        const ex = d.cart.find((c) => c.productId === productId)
        const q = Math.min(p.stock, (ex?.qty ?? 0) + qty)
        return { cart: ex ? d.cart.map((c) => (c.productId === productId ? { ...c, qty: q, selected: true } : c)) : [...d.cart, { productId, qty: q, selected: true }] }
      })
      toast(`${p.name} ditambahkan ke keranjang`)
      return true
    },
    async setQty(productId: number, qty: number) {
      const p = product(productId); if (!p) return
      const q = Math.max(1, Math.min(p.stock, Math.floor(qty) || 1))
      if (!guest) return server(() => api.patch<CartReply>(`/cart/items/${productId}`, { qty: q }))
      if (qty > p.stock) toast(`Stok tersedia hanya ${p.stock}.`, 'err')
      patch((d) => ({ cart: d.cart.map((c) => (c.productId === productId ? { ...c, qty: q } : c)) }))
    },
    async removeFromCart(productId: number) {
      if (!guest) return server(() => api.delete<CartReply>(`/cart/items/${productId}`), 'Produk dihapus dari keranjang')
      patch((d) => ({ cart: d.cart.filter((c) => c.productId !== productId) })); toast('Produk dihapus dari keranjang')
    },
    async toggleSelect(productId: number) {
      const cur = db.cart.find((c) => c.productId === productId)?.selected ?? true
      if (!guest) return server(() => api.patch<CartReply>(`/cart/items/${productId}`, { selected: !cur }))
      patch((d) => ({ cart: d.cart.map((c) => (c.productId === productId ? { ...c, selected: !cur } : c)) }))
    },
    async selectAll(on: boolean) {
      if (!guest) return server(() => api.patch<CartReply>('/cart/select', { selected: on }))
      patch((d) => ({ cart: d.cart.map((c) => ({ ...c, selected: on && (product(c.productId)?.stock ?? 0) > 0 })) }))
    },
    async toggleWish(productId: number) {
      if (blocked) return deny()
      const has = db.wishlist.includes(productId)
      if (guest) { patch((d) => ({ wishlist: has ? d.wishlist.filter((x) => x !== productId) : [...d.wishlist, productId] })); return toast(has ? 'Dihapus dari wishlist' : 'Disimpan ke wishlist') }
      const r = await call(() => api.post<{ productIds: number[]; added: boolean }>(`/wishlist/${productId}/toggle`), false)
      if (!r.ok) return toast(r.error, 'err')
      patch(() => ({ wishlist: r.data.productIds })); toast(r.data.added ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist')
    },
  }
}
