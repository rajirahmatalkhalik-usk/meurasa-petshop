import { ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/ui'
import { cx } from '@/lib/cx'

export const Stat = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'orange' }) => (
  <Card className={cx('p-5', tone === 'orange' && 'border-orange/30 bg-orange-soft/40')}>
    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
    <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
    {sub && <p className="mt-1 flex items-center gap-1 text-xs text-sage"><ArrowUpRight className="size-3" />{sub}</p>}
  </Card>
)

export default Stat
