/**
 * Bahan yang diterima setiap modul aksi (`store/actions/*.ts`).
 */

import type { DB, Product, Toast, User } from '@/types'

/** Hasil pemanggilan API: data, atau pesan error siap tampil. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

export interface ActionContext {
  /** Snapshot data saat ini dari API (hanya untuk dibaca). */
  db: DB
  /** Pengguna yang sedang login, atau null. */
  user: User | null
  /** Mengubah state lokal sementara — HANYA untuk keranjang/wishlist tamu (di memori) dan hasil balasan API keranjang. */
  patch: (fn: (d: DB) => Partial<DB>) => void
  /** Memuat ulang snapshot dari API. */
  refresh: () => Promise<void>
  /**
   * Menjalankan pemanggilan API. Bila `reload` true (default) snapshot dimuat ulang setelah sukses.
   * Tidak menampilkan toast error — pemanggil yang memutuskan.
   */
  call: <T>(fn: () => Promise<T>, reload?: boolean) => Promise<Result<T>>
  /** Seperti `call`, tetapi menampilkan toast sukses/gagal. Mengembalikan true bila sukses. */
  run: (fn: () => Promise<unknown>, successText?: string) => Promise<boolean>
  toast: (text: string, tone?: Toast['tone']) => void
  product: (id: number) => Product | undefined
  isOwner: (userId: number) => boolean
}
