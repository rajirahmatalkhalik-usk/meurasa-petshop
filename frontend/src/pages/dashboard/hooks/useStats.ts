/**
 * Ringkasan angka (pendapatan 30 hari dari API, pesanan tertunda, stok menipis).
 */

import { useStore } from '@/store'
import { growthText, useSalesStats } from './useSalesStats'

export function useStats() {
  const { db } = useStore()
  const sales = useSalesStats(30)
  const paid = db.orders.filter((o) => !['menunggu_pembayaran', 'dibatalkan'].includes(o.status))
  return {
    sales,
    revenue: sales.data?.revenue ?? 0,
    growth: growthText(sales.data),
    pending: db.orders.filter((o) => ['diproses', 'dikemas'].includes(o.status)).length,
    low: db.products.filter((p) => p.stock <= 5),
    paidCount: paid.length,
  }
}

export default useStats
