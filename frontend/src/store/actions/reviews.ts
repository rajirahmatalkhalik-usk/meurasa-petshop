/**
 * Ulasan: kirim, moderasi (admin), dan balas.
 * Endpoint: POST /reviews, PATCH /reviews/:id/moderation, POST /reviews/:id/replies
 */

import { REVIEW_STATUS_LABEL } from '@/constants'
import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type Reply, type Review, type ReviewStatus } from '@/types'

export function createReviewsActions({ call, run, toast }: ActionContext) {
  const actions = {
    /** Ulasan baru selalu masuk antrean moderasi. Mengembalikan pesan error atau null. */
    async addReview(r: Omit<Review, 'id' | 'userId' | 'date' | 'status'>): Promise<string | null> {
      const res = await call(() => api.post('/reviews', { productId: r.productId, orderId: r.orderId, rating: r.rating, text: r.text, aspects: r.aspects, images: r.images ?? [] }))
      if (!res.ok) return res.error
      toast('Ulasan terkirim dan menunggu moderasi admin.'); return null
    },
    moderateReview(id: number, status: ReviewStatus, note?: string) {
      return run(() => api.patch(`/reviews/${id}/moderation`, { status, note: note || undefined }), `Status ulasan: ${REVIEW_STATUS_LABEL[status]}`)
    },
    setReviewStatus(id: number, status: ReviewStatus) { return actions.moderateReview(id, status) },
    /** Peran (`by`) ditentukan server dari akun yang login. */
    replyReview(id: number, _by: Reply['by'], text: string) { return run(() => api.post(`/reviews/${id}/replies`, { text }), 'Balasan terkirim') },
  }
  return actions
}
