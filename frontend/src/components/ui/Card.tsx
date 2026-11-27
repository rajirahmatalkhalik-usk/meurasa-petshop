import { type ReactNode } from 'react'
import { cx } from '@/lib/cx'

export const Card = ({ className, children }: { className?: string; children: ReactNode }) =>
  <div className={cx('rounded-2xl border border-line bg-white shadow-soft', className)}>{children}</div>

export default Card
