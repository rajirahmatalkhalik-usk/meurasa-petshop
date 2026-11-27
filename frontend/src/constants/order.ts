/**
 * Label dan urutan status pesanan.
 */

import { type OrderStatus } from '@/types'

export const STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu_pembayaran: 'Menunggu Pembayaran', diproses: 'Diproses', dikemas: 'Dikemas',
  dikirim: 'Dikirim', selesai: 'Selesai', dibatalkan: 'Dibatalkan',
}

export const STATUS_FLOW: OrderStatus[] = ['menunggu_pembayaran', 'diproses', 'dikemas', 'dikirim', 'selesai']
