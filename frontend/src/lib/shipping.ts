/**
 * Logika simulasi ongkir. Semua angka tarif berasal dari ShipConfig di state, bukan dari komponen.
 */

import { wibHour } from './format'
import { type District, type ShipConfig, type ShipLine, type ShipMethod, type ShipQuote } from '@/types'

const rad = (d: number) => (d * Math.PI) / 180

export function distanceKm(cfg: ShipConfig, d: Pick<District, 'lat' | 'lng'>) {
  const R = 6371
  const dLat = rad(d.lat - cfg.store.lat), dLng = rad(d.lng - cfg.store.lng)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(cfg.store.lat)) * Math.cos(rad(d.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a)) * cfg.roadFactor
}

export function packageWeight(cfg: ShipConfig, lines: ShipLine[]) {
  const actualKg = lines.reduce((a, l) => a + (l.p.ship.grams * l.qty) / 1000, 0)
  const volumetricKg = lines.reduce((a, l) => a + (l.p.ship.l * l.p.ship.w * l.p.ship.h * l.qty) / cfg.volumetricDivisor, 0)
  const chargeKg = Math.max(1, Math.ceil(Math.max(actualKg, volumetricKg)))
  const packages = Math.max(1, Math.ceil(chargeKg / cfg.maxKgPerPackage))
  return { actualKg, volumetricKg, chargeKg, packages }
}

export function quote(cfg: ShipConfig, district: District | undefined, lines: ShipLine[], method: ShipMethod, now = new Date()): ShipQuote {
  const w = packageWeight(cfg, lines)
  const dist = district ? distanceKm(cfg, district) : 0
  const base: ShipQuote = { method, available: true, price: 0, distanceKm: dist, ...w, simulated: true }
  if (method.id === 'ambil') return base
  if (!district) return { ...base, available: false, reason: 'Alamat belum dipilih.' }
  if (!method.zones.includes(district.zone))
    return { ...base, available: false, reason: district.zone === 'luar' ? `${district.name} di luar cakupan kurir toko.` : `Tidak melayani kecamatan ${district.name}.` }
  if (method.id === 'sameday') {
    if (!district.sameday) return { ...base, available: false, reason: `Same day belum menjangkau ${district.name}.` }
    if (wibHour(now) >= cfg.sameDayCutoff) return { ...base, available: false, reason: `Batas pemesanan same day pukul ${cfg.sameDayCutoff}.00 WIB sudah lewat.` }
  }
  const raw = method.base + method.perKm * Math.max(0, dist - method.freeDistance) + method.perKg * (w.chargeKg - 1) + cfg.extraPackageFee * (w.packages - 1)
  const price = Math.min(method.max, Math.max(method.min, Math.round(raw / 500) * 500))
  return { ...base, price }
}
