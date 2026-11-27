/**
 * Label status moderasi ulasan.
 */

import { type ReviewStatus } from '@/types'

export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = { menunggu: 'Menunggu moderasi', tampil: 'Dipublikasikan', ditinjau: 'Ditandai untuk ditinjau', disembunyikan: 'Ditolak / disembunyikan' }
