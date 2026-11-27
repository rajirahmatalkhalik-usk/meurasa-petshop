import { Badge } from '@/components/ui'
import { type TicketStatus } from '@/types'

const TICKET_TONE: Record<TicketStatus, 'orange' | 'sage' | 'ink' | 'muted'> = { baru: 'orange', diproses: 'sage', dijawab: 'ink', selesai: 'muted' }

export const TicketBadge = ({ s }: { s: TicketStatus }) => <Badge tone={TICKET_TONE[s]}>{s[0].toUpperCase() + s.slice(1)}</Badge>

export default TicketBadge
