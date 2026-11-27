/**
 * Voucher, konfigurasi ongkir, dan profil toko.
 * Endpoint: /vouchers, PUT /shipping-config, PUT /shops/:id
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type ShipConfig, type Shop, type Voucher } from '@/types'

export function createShopActions({ call, run, toast }: ActionContext) {
  return {
    async saveVoucher(v: Voucher): Promise<string | null> {
      const body = { code: v.code, type: v.type, value: v.value, minSpend: v.minSpend, maxDiscount: v.maxDiscount, limit: v.limit, start: v.start, end: v.end, active: v.active, desc: v.desc }
      const r = await call(() => (v.id ? api.put(`/vouchers/${v.id}`, body) : api.post('/vouchers', body)))
      if (!r.ok) return r.error
      toast('Voucher disimpan'); return null
    },
    setShipping(cfg: ShipConfig) { return run(() => api.put('/shipping-config', cfg), 'Konfigurasi pengiriman disimpan') },
    saveShop(s: Shop) {
      const { name, description, address, phone, wa, email, hours, instagram, tiktok, facebook } = s
      return run(() => api.put(`/shops/${s.id}`, { name, description, address, phone, wa, email, hours, instagram, tiktok, facebook }), 'Profil toko disimpan')
    },
  }
}
