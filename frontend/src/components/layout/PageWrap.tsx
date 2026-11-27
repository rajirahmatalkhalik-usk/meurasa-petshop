/**
 * Pembungkus lebar halaman (Wrap) dan breadcrumb (Crumb).
 */

import { ChevronRight } from 'lucide-react'
import { cx } from '@/lib/cx'
import { go } from '@/router/navigation'

export const Wrap = ({ children, className = '' }: { children: React.ReactNode; className?: string }) =>
  <div className={cx('mx-auto w-full max-w-[1240px] px-4 md:px-8', className)}>{children}</div>

export const Crumb = ({ items }: { items: [string, string?][] }) => (
  <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
    {items.map(([label, to], i) => (
      <span key={i} className="flex items-center gap-1.5">
        {i > 0 && <ChevronRight className="size-3" />}
        {to ? <button onClick={() => go(to)} className="hover:text-sage">{label}</button> : <span className="text-ink">{label}</span>}
      </span>
    ))}
  </nav>
)
