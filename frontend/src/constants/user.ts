/**
 * Label peran staf, daftar hak akses, dan preferensi notifikasi.
 */

import { type NotifKey, type StaffRole } from '@/types'

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = { pemilik: 'Pemilik toko', sekretaris: 'Sekretaris toko', admin_toko: 'Admin toko', staf_gudang: 'Staf gudang' }

export const PERMS: [string, string][] = [['produk', 'Kelola produk & stok'], ['pesanan', 'Kelola pesanan & pengiriman'], ['ulasan', 'Balas ulasan'], ['laporan', 'Lihat laporan'], ['toko', 'Ubah profil toko']]

export const NOTIF_LABEL: Record<NotifKey, [string, string]> = {
  pesanan: ['Pembaruan status pesanan', 'Saat pesanan diproses, dikemas, atau selesai'],
  pembayaran: ['Pembayaran', 'Konfirmasi dan pengingat pembayaran (simulasi)'],
  pengiriman: ['Pengiriman', 'Nomor resi dan status kurir'],
  promo: ['Promo dan voucher', 'Kode voucher dan promo bulanan'],
  ulasan: ['Balasan ulasan', 'Saat penjual atau admin membalas ulasan Anda'],
  admin: ['Informasi penting dari admin', 'Balasan pesan bantuan dan pengumuman akun'],
}

export const DEFAULT_PREFS: Record<NotifKey, boolean> = { pesanan: true, pembayaran: true, pengiriman: true, promo: false, ulasan: true, admin: true }
