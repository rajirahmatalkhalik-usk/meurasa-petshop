/**
 * Masuk, keluar, dan daftar akun.
 * Endpoint: POST /auth/login, POST /auth/register, POST /auth/logout, POST /cart/merge
 */

import { api, errorMessage, tokenStore } from '@/lib/api'
import { go } from '@/router/navigation'
import { type ActionContext } from '@/store/context'
import { type User } from '@/types'

interface AuthResult { token: string; user: User }

export function createAuthActions({ db, patch, toast, refresh }: ActionContext) {
  /** Simpan token, gabungkan keranjang/wishlist tamu ke akun (pembeli), lalu muat ulang data. */
  const startSession = async (r: AuthResult): Promise<User> => {
    tokenStore.set(r.token)
    if (r.user.role === 'pembeli' && (db.cart.length || db.wishlist.length)) {
      try { await api.post('/cart/merge', { lines: db.cart, wishlist: db.wishlist }) } catch { /* keranjang tamu gagal digabung; tidak menghalangi login */ }
    }
    patch(() => ({ cart: [], wishlist: [] }))
    await refresh()
    return r.user
  }

  return {
    async login(email: string, password: string): Promise<User | string> {
      try { return await startSession(await api.post<AuthResult>('/auth/login', { email: email.trim(), password })) } catch (e) { return errorMessage(e) }
    },
    async register(name: string, email: string, phone: string, password: string): Promise<User | string> {
      try { return await startSession(await api.post<AuthResult>('/auth/register', { name, email, phone, password })) } catch (e) { return errorMessage(e) }
    },
    async logout() {
      try { await api.post('/auth/logout') } catch { /* token mungkin sudah tidak berlaku; tetap keluar di sisi klien */ }
      tokenStore.clear()
      patch(() => ({ cart: [], wishlist: [] }))
      await refresh()
      toast('Anda telah keluar.'); go('/')
    },
  }
}
