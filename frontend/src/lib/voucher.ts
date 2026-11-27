/**
 * Validasi voucher dan perhitungan diskon.
 */

import { type Voucher } from '@/types'

export type VoucherCheck = { ok: true; discount: number } | { ok: false; reason: string }

export function checkVoucher(v: Voucher | undefined, subtotal: number, today = new Date()): VoucherCheck {
  if (!v) return { ok: false, reason: 'Kode voucher tidak ditemukan.' }
  if (!v.active) return { ok: false, reason: 'Voucher sedang tidak aktif.' }
  const d = today.toISOString().slice(0, 10)
  if (d < v.start) return { ok: false, reason: `Voucher baru berlaku mulai ${v.start}.` }
  if (d > v.end) return { ok: false, reason: 'Masa berlaku voucher sudah berakhir.' }
  if (v.limit !== undefined && v.used >= v.limit) return { ok: false, reason: 'Kuota pemakaian voucher sudah habis.' }
  if (subtotal < v.minSpend) return { ok: false, reason: `Minimal belanja ${'Rp' + v.minSpend.toLocaleString('id-ID')} untuk voucher ini.` }
  let disc = v.type === 'nominal' ? v.value : Math.floor((subtotal * v.value) / 100)
  if (v.type === 'persen' && v.maxDiscount) disc = Math.min(disc, v.maxDiscount)
  return { ok: true, discount: Math.min(disc, subtotal) }
}
