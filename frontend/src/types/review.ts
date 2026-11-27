/**
 * Tipe data ulasan produk beserta balasannya.
 * Calon tabel database: reviews, review_replies.
 */

export type ReviewStatus = 'menunggu' | 'tampil' | 'ditinjau' | 'disembunyikan'

export type AspectKey = 'kualitas' | 'kondisi' | 'sesuai' | 'kemasan'

export interface Reply { by: 'penjual' | 'admin'; name: string; text: string; at: string }

export interface Review {
  id: number; productId: number; userId: number; orderId?: string; rating: number; text: string; date: string
  status: ReviewStatus; aspects?: Partial<Record<AspectKey, number | null>>; images?: string[]; replies?: Reply[]; modNote?: string
  /** Nama pengulas — diisi server (frontend tidak memuat data pengguna lain). */
  userName?: string
}
