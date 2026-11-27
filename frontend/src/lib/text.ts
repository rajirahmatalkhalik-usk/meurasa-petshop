/**
 * Utilitas teks: slug, sensor email, validasi URL, deteksi data pribadi.
 */

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const maskEmail = (e: string) => { const [u, d] = e.split('@'); return `${u.slice(0, 2)}***@${d ?? ''}` }

export const isUrl = (s: string) => !s || /^https:\/\/[^\s]+\.[^\s]+/.test(s)

/** Mencegah balasan memuat nomor telepon/email (informasi pribadi). */
export const hasPersonalInfo = (t: string) => /\S+@\S+\.\S+/.test(t) || /(\d[\s-]?){9,}/.test(t)
