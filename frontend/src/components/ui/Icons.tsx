/**
 * Ikon media sosial dan chip merek bank/e-wallet.
 */

import { cx } from '@/lib/cx'

/** Glyph sederhana (bukan logo resmi) untuk tautan media sosial contoh. */
export const InstagramIcon = ({ className = 'size-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
)

export const TiktokIcon = ({ className = 'size-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" /></svg>
)

export const BrandChip = ({ short, color, className }: { short: string; color: string; className?: string }) => (
  <span className={cx('inline-grid h-7 min-w-11 place-items-center rounded-md px-1.5 text-[10.5px] font-extrabold tracking-tight text-white', className)} style={{ background: color }} title={`${short} (placeholder, bukan logo resmi)`}>{short}</span>
)
