/**
 * Administrasi pengguna & staf toko (admin/pemilik).
 * Endpoint: /admin/users, /shops/:id/staff, /staff/:id, POST /shops/:id/transfer-ownership
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type AccountRequest, type StaffRole, type User } from '@/types'

export function createUsersActions({ call, run, toast }: ActionContext) {
  /** Jalankan lalu kembalikan pesan error (atau null) — pola yang dipakai form. */
  const withError = async (fn: () => Promise<unknown>, okText: string): Promise<string | null> => {
    const r = await call(fn)
    if (!r.ok) return r.error
    toast(okText); return null
  }
  return {
    setUserStatus(id: number, status: User['status']) { return run(() => api.patch(`/admin/users/${id}/status`, { status }), 'Status pengguna diperbarui') },
    adminChangeEmail(userId: number, email: string, basis: AccountRequest['basis']) { return withError(() => api.post(`/admin/users/${userId}/change-email`, { email, basis }), 'Email diperbarui') },
    adminResetPassword(userId: number, basis: AccountRequest['basis']) { return run(() => api.post(`/admin/users/${userId}/reset-password`, { basis }), 'Reset kata sandi dimulai (simulasi)') },
    setFeeStatus(reqId: number, feeStatus: AccountRequest['feeStatus']) { return run(() => api.patch(`/admin/account-requests/${reqId}/fee-status`, { feeStatus }), 'Status biaya diperbarui') },
    addStaff(s: { name: string; email: string; phone: string; staffRole: StaffRole; perms: string[]; shopId: number }) {
      return withError(() => api.post(`/shops/${s.shopId}/staff`, { name: s.name, email: s.email, phone: s.phone, staffRole: s.staffRole, perms: s.perms }), 'Anggota staf ditambahkan')
    },
    updateStaff(id: number, s: { staffRole: StaffRole; perms: string[] }) { return withError(() => api.put(`/staff/${id}`, s), 'Hak akses diperbarui') },
    removeStaff(id: number) { return withError(() => api.delete(`/staff/${id}`), 'Anggota staf dihapus') },
    transferOwnership(shopId: number, newOwnerId: number) { return withError(() => api.post(`/shops/${shopId}/transfer-ownership`, { newOwnerId }), 'Kepemilikan toko dialihkan') },
  }
}
