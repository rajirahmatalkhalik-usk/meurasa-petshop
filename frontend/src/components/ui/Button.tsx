import { type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cx } from '@/lib/cx'

type BtnVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger'

export function Button({ variant = 'primary', size = 'md', loading, className, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const v = {
    primary: 'bg-sage text-cream hover:bg-sage-deep',
    accent: 'bg-orange text-ink hover:bg-[#ee8a45]',
    outline: 'border border-line bg-white text-ink hover:border-sage hover:text-sage',
    ghost: 'text-sage hover:bg-sage-soft',
    danger: 'border border-danger/30 bg-white text-danger hover:bg-danger/5',
  }[variant]
  const s = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-[15px]' }[size]
  return (
    <button {...p} disabled={p.disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50', v, s, className)}>
      {loading && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  )
}

export default Button
