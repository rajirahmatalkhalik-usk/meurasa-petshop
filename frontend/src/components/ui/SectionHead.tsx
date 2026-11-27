import { type ReactNode } from 'react'

export function SectionHead({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-orange-deep">{eyebrow}</p>}
        <h2 className="text-2xl font-extrabold md:text-[28px]">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export default SectionHead
