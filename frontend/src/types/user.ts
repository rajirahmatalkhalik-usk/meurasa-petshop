/**
 * Tipe data pengguna, staf toko, alamat, dan notifikasi.
 * Koleksi MongoDB: users, addresses, notifications, account_requests.
 */

export type Role = 'pembeli' | 'penjual' | 'admin'

export type StaffRole = 'pemilik' | 'sekretaris' | 'admin_toko' | 'staf_gudang'

export type NotifKey = 'pesanan' | 'pembayaran' | 'pengiriman' | 'promo' | 'ulasan' | 'admin'

export interface User {
  id: number; name: string; email: string; phone: string; role: Role
  status: 'aktif' | 'nonaktif'; joined: string; avatar?: string
  shopId?: number; staffRole?: StaffRole; perms?: string[]
  notifPrefs?: Record<NotifKey, boolean>; resetPending?: boolean
}

export interface Address {
  id: number; userId: number; label: string; recipient: string; phone: string
  street: string; district: string; city: 'Banda Aceh' | 'Aceh Besar'; postal: string; primary: boolean
}

export interface AccountRequest {
  id: number; userId: number; type: 'email' | 'password'; basis: 'permintaan' | 'keamanan'
  fee: number; feeStatus: 'belum_dibayar' | 'dibayar' | 'dibebaskan' | 'dibatalkan'; detail: string; at: string
}

export interface Notif { id: number; userId: number; type: NotifKey; text: string; at: string; read: boolean; link?: string }
