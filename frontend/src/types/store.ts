/**
 * Bentuk snapshot data (DB) yang dikirim API `GET /api/bootstrap` sesuai peran pengguna,
 * serta input untuk membuat pesanan. Snapshot hanya di memori — sumber kebenaran adalah MongoDB.
 */

import { type Ticket } from './help'
import { type Order, type Voucher } from './order'
import { type Animal, type AnimalRequest, type Category, type CatRequest, type Product } from './product'
import { type Review } from './review'
import { type ShipConfig } from './shipping'
import { type Log, type Shop } from './shop'
import { type AccountRequest, type Address, type Notif, type User } from './user'

export interface CartLine { productId: number; qty: number; selected?: boolean }

export interface Toast { id: number; text: string; tone: 'ok' | 'err' }

export interface DB {
  products: Product[]; users: User[]; addresses: Address[]; orders: Order[]
  reviews: Review[]; logs: Log[]; cart: CartLine[]; wishlist: number[]; sessionId: number | null
  categories: Category[]; animals: Animal[]; vouchers: Voucher[]; tickets: Ticket[]; catRequests: CatRequest[]; animalRequests: AnimalRequest[]
  accountRequests: AccountRequest[]; notifs: Notif[]; shops: Shop[]; shipping: ShipConfig
  settings: { maintenance: boolean; freeShipMin: number; banner: string; serviceFee: { email: number; password: number } }
}

/** Harga, ongkir, dan diskon dihitung ulang oleh server; klien hanya mengirim pilihan. */
export interface PlaceOrderInput { addressId: number; methodId: string; payment: string; voucher?: string }

/** Kanal pembayaran yang ditawarkan server (VA bank, gerai) — dipakai checkout dan halaman bayar. */
export interface PaymentChannel { id: string; label: string; short: string; group: 'va' | 'qr' | 'store' }

/** Konfigurasi pembayaran dari server. */
export interface PaymentMeta { driver: 'midtrans' | 'simulation'; configured: boolean; expiryHours: number; channels: PaymentChannel[]; codLabel: string }

export interface BootstrapMeta { payment: PaymentMeta }
