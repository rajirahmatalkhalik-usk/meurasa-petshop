/**
 * Master data kategori & jenis hewan, serta permintaan dari penjual.
 * Endpoint: /categories, /animals, /category-requests, /animal-requests
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type AnimalRequest, type CatRequest, type RequestStatus } from '@/types'

export function createCatalogActions({ call, toast }: ActionContext) {
  const withError = async (fn: () => Promise<unknown>, okText: string): Promise<string | null> => {
    const r = await call(fn)
    if (!r.ok) return r.error
    toast(okText); return null
  }
  return {
    submitCatRequest(r: Omit<CatRequest, 'id' | 'sellerId' | 'status' | 'createdAt'>) { return withError(() => api.post('/category-requests', r), 'Permintaan kategori dikirim ke admin') },
    submitAnimalRequest(r: Omit<AnimalRequest, 'id' | 'sellerId' | 'status' | 'createdAt'>) { return withError(() => api.post('/animal-requests', r), 'Permintaan jenis hewan dikirim ke admin') },
    /** Jenis hewan hanya masuk daftar master setelah disetujui admin (dibuat oleh server). */
    reviewAnimalRequest(id: number, status: RequestStatus, note?: string) { return withError(() => api.patch(`/animal-requests/${id}/review`, { status, note: note || undefined }), `Permintaan ${status}`) },
    reviewCatRequest(id: number, status: CatRequest['status'], note?: string) { return withError(() => api.patch(`/category-requests/${id}/review`, { status, note: note || undefined }), `Permintaan ${status}`) },
    /** Jenis hewan juga membawa `blurb` dan `image` (data URL; null = hapus gambar). */
    saveCategory(kind: 'categories' | 'animals', item: { id: string; name: string; blurb?: string; image?: string | null }, isNew: boolean) {
      if (!item.name.trim()) return Promise.resolve('Nama wajib diisi.')
      const body = kind === 'animals'
        ? { name: item.name, blurb: item.blurb?.trim() || undefined, image: item.image ?? null }
        : { name: item.name }
      return withError(() => (isNew ? api.post(`/${kind}`, body) : api.put(`/${kind}/${encodeURIComponent(item.id)}`, body)), 'Data disimpan')
    },
    setCategoryStatus(kind: 'categories' | 'animals', id: string, status: 'aktif' | 'nonaktif', moveTo?: string) {
      return withError(() => api.patch(`/${kind}/${encodeURIComponent(id)}/status`, { status, moveTo: moveTo || undefined }), 'Status diperbarui')
    },
  }
}
