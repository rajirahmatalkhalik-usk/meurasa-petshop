/**
 * Statistik penjualan dari API (`GET /stats/sales`), dihitung server dari pesanan sungguhan di MongoDB.
 * Dimuat ulang saat data toko berubah (jumlah/status pesanan) agar angka dashboard tetap mutakhir.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, errorMessage } from '@/lib/api'
import { useStore } from '@/store'

export interface SalesPoint { date: string; total: number; orders: number }
export interface SalesStats {
  series: SalesPoint[]; revenue: number; orders: number; avgOrder: number
  previousRevenue: number; growthPct: number | null; from: string; to: string
}
export interface SalesState { data: SalesStats | null; loading: boolean; error: string | null; retry: () => void }

export function useSalesStats(days = 30): SalesState {
  const { db } = useStore()
  const [data, setData] = useState<SalesStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [nonce, setNonce] = useState(0)
  // Berubah setiap ada pesanan baru / status pesanan berubah.
  const signature = useMemo(() => db.orders.map((o) => `${o.id}:${o.status}`).join('|'), [db.orders])

  useEffect(() => {
    const ctl = new AbortController()
    setLoading(true)
    api.get<SalesStats>('/stats/sales', { days }, ctl.signal)
      .then((d) => { setData(d); setError(null) })
      .catch((e) => { if (!ctl.signal.aborted) setError(errorMessage(e)) })
      .finally(() => { if (!ctl.signal.aborted) setLoading(false) })
    return () => ctl.abort()
  }, [days, signature, nonce])

  const retry = useCallback(() => setNonce((n) => n + 1), [])
  return { data, loading, error, retry }
}

/** Teks perbandingan dengan periode sebelumnya; kosong bila belum ada pembanding (bukan angka karangan). */
export const growthText = (s: SalesStats | null) =>
  s && s.growthPct !== null ? `${s.growthPct >= 0 ? '+' : ''}${s.growthPct.toLocaleString('id-ID')}% vs 30 hari sebelumnya` : undefined

export default useSalesStats
