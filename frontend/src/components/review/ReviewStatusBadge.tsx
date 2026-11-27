import { Badge } from '@/components/ui'
import { REVIEW_STATUS_LABEL } from '@/constants'
import { type Review } from '@/types'

const RS_TONE = { menunggu: 'orange', tampil: 'sage', ditinjau: 'ink', disembunyikan: 'danger' } as const

export const ReviewStatusBadge = ({ s }: { s: Review['status'] }) => <Badge tone={RS_TONE[s]}>{REVIEW_STATUS_LABEL[s]}</Badge>

export default ReviewStatusBadge
