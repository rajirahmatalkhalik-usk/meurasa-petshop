/**
 * Tipe data konfigurasi pengiriman dan hasil perhitungan ongkir.
 */

import { type Product } from './product'

export type Zone = 'banda' | 'sekitar' | 'luar'

export interface District { name: string; city: 'Banda Aceh' | 'Aceh Besar'; lat: number; lng: number; zone: Zone; sameday: boolean }

export interface ShipMethod { id: string; name: string; zones: Zone[]; base: number; perKm: number; perKg: number; min: number; max: number; eta: string; freeDistance: number }

export interface ShipConfig {
  store: { lat: number; lng: number }; roadFactor: number; volumetricDivisor: number; maxKgPerPackage: number; extraPackageFee: number
  sameDayCutoff: number; methods: ShipMethod[]; districts: District[]
}

// Logika simulasi ongkir & voucher. Semua angka tarif berasal dari ShipConfig / Voucher di state, bukan dari komponen.
export interface ShipLine { p: Product; qty: number }

export interface ShipQuote {
  method: ShipMethod; available: boolean; reason?: string; price: number
  distanceKm: number; actualKg: number; volumetricKg: number; chargeKg: number; packages: number; simulated: boolean
}
