/**
 * Membuat pesanan, simulasi pembayaran, dan ubah status pesanan.
 * Endpoint: POST /orders, POST /orders/:id/pay (hanya driver simulasi), POST /orders/:id/payment,
 *           POST /orders/:id/payment-sync, PATCH /orders/:id/status
 * Harga, ongkir, diskon voucher, dan stok dihitung/dipotong oleh server.
 */

import { api } from '@/lib/api'
import { STATUS_LABEL } from '@/constants'
import { type ActionContext } from '@/store/context'
import { type Order, type OrderStatus, type PaymentInfo, type PlaceOrderInput } from '@/types'

export function createOrdersActions({ call, run }: ActionContext) {
  return {
    /** Memproses baris keranjang terpilih di server. Mengembalikan pesanan, atau pesan error. */
    async placeOrder(inp: PlaceOrderInput): Promise<Order | string> {
      const r = await call(() => api.post<Order>('/orders', inp))
      return r.ok ? r.data : r.error
    },
    /** Membuat/mengambil tagihan Midtrans (nomor VA, kode gerai, atau tautan). `channel` mengganti kanal. Nominal dihitung server. */
    async createPayment(orderId: string, channel?: string): Promise<PaymentInfo | { error: string }> {
      const r = await call(() => api.post<PaymentInfo>(`/orders/${encodeURIComponent(orderId)}/payment`, channel ? { channel } : {}))
      return r.ok ? r.data : { error: r.error }
    },
    /** Rekonsiliasi ke Midtrans lalu muat ulang data. Mengembalikan status pesanan & status Midtrans, atau pesan error. */
    async syncPayment(orderId: string): Promise<{ status: string; midtransStatus?: string | null; midtrans?: { status_code?: string | null; transaction_status?: string | null; status_message?: string | null } | null } | { error: string }> {
      const r = await call(() => api.post<{ status: string; midtransStatus?: string | null; midtrans?: { status_code?: string | null; transaction_status?: string | null; status_message?: string | null } | null }>(`/orders/${encodeURIComponent(orderId)}/payment-sync`))
      return r.ok ? r.data : { error: r.error }
    },
    simulatePay(orderId: string) { return run(() => api.post(`/orders/${encodeURIComponent(orderId)}/pay`)) },
    setOrderStatus(orderId: string, status: OrderStatus, resi?: string) {
      return run(() => api.patch(`/orders/${encodeURIComponent(orderId)}/status`, { status, resi: resi || undefined }), `Status ${orderId} → ${STATUS_LABEL[status]}`)
    },
  }
}
