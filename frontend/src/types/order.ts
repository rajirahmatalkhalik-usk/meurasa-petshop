/**
 * Tipe data pesanan dan voucher.
 * Calon tabel database: orders, order_items, vouchers.
 */

export type OrderStatus = 'menunggu_pembayaran' | 'diproses' | 'dikemas' | 'dikirim' | 'selesai' | 'dibatalkan'

export interface OrderItem { productId: number; qty: number; price: number }

/** Tagihan yang dibuat Midtrans: nomor VA, kode bayar gerai, atau tautan halaman bayar (BSI/SeaBank). */
export interface PaymentInfo {
  kind: 'va' | 'qr' | 'store' | 'redirect'; channel: string; label: string; short?: string
  vaNumber?: string; qrUrl?: string; qrString?: string; paymentCode?: string; store?: string; redirectUrl?: string; expiresAt: string; transactionId?: string
}

export interface Order {
  id: string; userId: number; items: OrderItem[]; shipping: number; courier: string
  payment: string; status: OrderStatus; createdAt: string; addressId: number; resi?: string
  discount?: number; voucher?: string; shipNote?: string
  paymentChannel?: string; paymentInfo?: PaymentInfo; midtransStatus?: string
  timeline: { status: string; at: string; note: string }[]
}

export interface Voucher {
  id: number; code: string; type: 'nominal' | 'persen'; value: number; minSpend: number; maxDiscount?: number
  start: string; end: string; active: boolean; limit?: number; used: number; desc: string
}
