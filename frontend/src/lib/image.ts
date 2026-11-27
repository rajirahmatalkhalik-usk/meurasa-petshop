/**
 * Utilitas gambar: URL gambar, kompresi, dan validasi unggahan.
 */

import { type Product } from '@/types'

/**
 * Hanya gambar lokal yang dimuat: data URL hasil unggahan, blob URL, atau file di folder `public` ("/…").
 * Referensi lain (mis. ID/URL layanan foto pihak ketiga dari data lama) diabaikan → null, tampilkan placeholder.
 */
export const isLocalImage = (ref?: string | null): ref is string => !!ref && /^(data:image\/|blob:|\/(?!\/))/.test(ref)

export const img = (ref?: string | null): string | null => (isLocalImage(ref) ? ref : null)

/** Placeholder lokal bila produk/hewan belum punya gambar. */
export const PLACEHOLDER_IMG = '/brand/favicon.png'

/** Kompres gambar ke thumbnail JPEG (pratinjau lokal, tidak diunggah ke server). */
export function fileToThumb(file: File, max = 480): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onerror = rej
    r.onload = () => {
      const im = new Image()
      im.onerror = rej
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height))
        const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
        res(c.toDataURL('image/jpeg', 0.72))
      }
      im.src = r.result as string
    }
    r.readAsDataURL(file)
  })
}

/** Daftar gambar produk; produk lama hanya punya `image`. */
export const productImages = (p: Pick<Product, 'image' | 'images'>) => (p.images ?? (p.image ? [p.image] : [])).filter(isLocalImage)

const IMG_TYPES = /^image\/(jpeg|jpg|png|webp)$/

export const MAX_IMG_BYTES = 5 * 1024 * 1024

/** Mengembalikan alasan penolakan, atau null jika file valid. */
export function imageError(f: File) {
  if (!IMG_TYPES.test(f.type)) return `${f.name}: format tidak didukung (gunakan JPG, JPEG, PNG, atau WebP).`
  if (f.size > MAX_IMG_BYTES) return `${f.name}: ${(f.size / 1048576).toFixed(1)} MB melebihi batas 5 MB.`
  return null
}
