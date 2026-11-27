import { Badge } from '@/components/ui'
import { type RequestStatus } from '@/types'

const REQ_TONE = { menunggu: 'orange', ditinjau: 'ink', disetujui: 'sage', ditolak: 'danger' } as const

const REQ_LABEL = { menunggu: 'Menunggu', ditinjau: 'Ditinjau', disetujui: 'Disetujui', ditolak: 'Ditolak' } as const

export const ReqBadge = ({ s }: { s: RequestStatus }) => <Badge tone={REQ_TONE[s]}>{REQ_LABEL[s]}</Badge>

export default ReqBadge
