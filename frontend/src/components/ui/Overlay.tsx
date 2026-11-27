/**
 * Lapisan di atas halaman (modal & drawer) yang selalu mengacu ke VIEWPORT.
 *
 * Dirender lewat portal ke <body> agar tidak terikat parent yang memakai
 * `transform` / `filter` / `backdrop-filter` (mis. header blur atau animasi fade-in),
 * yang membuat `position: fixed` mengikuti container, bukan layar.
 */

import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '@/lib/cx'

let locks = 0
function lockScroll() {
  if (locks++ === 0) {
    const gap = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (gap > 0) document.body.style.paddingRight = `${gap}px`
  }
  return () => {
    if (--locks === 0) { document.body.style.overflow = ''; document.body.style.paddingRight = '' }
  }
}

export function Overlay({ open, onClose, placement = 'center', closeOnDesktop, className, children }: {
  open: boolean; onClose: () => void; placement?: 'center' | 'left'
  /** Tutup otomatis saat layar ≥ 1024px (untuk drawer yang hanya ada di mobile/tablet). */
  closeOnDesktop?: boolean; className?: string; children: ReactNode
}) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const unlock = lockScroll()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    const mq = closeOnDesktop ? window.matchMedia('(min-width: 1024px)') : null
    const onMq = () => { if (mq?.matches) closeRef.current() }
    mq?.addEventListener('change', onMq)
    return () => { unlock(); window.removeEventListener('keydown', onKey); mq?.removeEventListener('change', onMq) }
  }, [open, closeOnDesktop])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className={cx('fixed inset-0 z-50 flex h-viewport', placement === 'center' ? 'items-center justify-center p-3 sm:p-6' : 'justify-start', className)} role="presentation">
      <div className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      {children}
    </div>,
    document.body,
  )
}

export default Overlay
