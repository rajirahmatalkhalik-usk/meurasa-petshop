/**
 * Checkbox dan toggle.
 */

import { type ReactNode } from 'react'
import { cx } from '@/lib/cx'

export function Checkbox({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} disabled={disabled} onClick={onChange} className="inline-flex items-center gap-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40">
      <span className={cx('grid size-5 shrink-0 place-items-center rounded-md border transition', on ? 'border-sage bg-sage text-cream' : 'border-line bg-white')}>
        {on && <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2.5 6.2l2.3 2.3 4.7-5" /></svg>}
      </span>{label}
    </button>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-sage' : 'bg-line')}>
      <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}
