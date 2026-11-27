/**
 * Akun milik pengguna yang sedang login: profil, sandi, notifikasi, alamat.
 * Endpoint: PATCH /me, PATCH /me/password, PUT /me/notification-preferences, POST /me/notifications/read, /me/addresses
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type Address, type NotifKey, type User } from '@/types'

export function createAccountActions({ user, call, run, toast }: ActionContext) {
  return {
    async updateUser(u: Partial<User>): Promise<string | null> {
      if (!user) return 'Silakan masuk terlebih dahulu.'
      const r = await call(() => api.patch('/me', { name: u.name ?? user.name, email: u.email ?? user.email, phone: u.phone ?? user.phone, avatar: 'avatar' in u ? u.avatar : user.avatar }))
      if (!r.ok) return r.error
      toast('Profil diperbarui'); return null
    },
    async changePassword(old: string, next: string): Promise<string | null> {
      const r = await call(() => api.patch('/me/password', { old, next }), false)
      if (!r.ok) return r.error
      toast('Kata sandi diperbarui'); return null
    },
    setNotifPrefs(prefs: Record<NotifKey, boolean>) { return run(() => api.put('/me/notification-preferences', prefs), 'Preferensi notifikasi disimpan') },
    async markNotifsRead() { await call(() => api.post('/me/notifications/read')) },
    saveAddress(a: Address): Promise<boolean> {
      const body = { label: a.label, recipient: a.recipient, phone: a.phone, street: a.street, district: a.district, city: a.city, postal: a.postal, primary: a.primary }
      return run(() => (a.id ? api.put(`/me/addresses/${a.id}`, body) : api.post('/me/addresses', body)), 'Alamat disimpan')
    },
    deleteAddress(id: number) { return run(() => api.delete(`/me/addresses/${id}`), 'Alamat dihapus') },
  }
}
