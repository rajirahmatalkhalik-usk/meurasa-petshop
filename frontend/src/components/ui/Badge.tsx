import { type ReactNode } from 'react'
import { STATUS_LABEL } from '@/constants'
import { cx } from '@/lib/cx'
import { type OrderStatus } from '@/types'

export function Badge({ tone = 'sage', children }: { tone?: 'sage' | 'orange' | 'muted' | 'danger' | 'ink'; children: ReactNode }) {
  const t = { sage: 'bg-sage-soft text-sage-deep', orange: 'bg-orange-soft text-orange-deep', muted: 'bg-cream-deep text-muted', danger: 'bg-danger/10 text-danger', ink: 'bg-ink text-cream' }[tone]
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', t)}>{children}</span>
}

export const StatusBadge = ({ s }: { s: OrderStatus }) => {
  const tone = ({ menunggu_pembayaran: 'orange', diproses: 'sage', dikemas: 'sage', dikirim: 'ink', selesai: 'muted', dibatalkan: 'danger' } as const)[s]
  return <Badge tone={tone}>{STATUS_LABEL[s]}</Badge>
}

export const SimBadge = ({ children = 'Simulasi' }: { children?: ReactNode }) => <Badge tone="orange">{children}</Badge>

export default Badge
