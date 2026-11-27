import { type ReactNode } from 'react'
import { cx } from '@/lib/cx'

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto no-scrollbar">
      <table className="w-full min-w-[640px] text-sm">
        <thead><tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wider text-muted">{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}

export const Td = ({ children, className }: { children: ReactNode; className?: string }) => <td className={cx('px-4 py-3 align-middle', className)}>{children}</td>

export default Table
