import { type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cx } from '@/lib/cx'
import { Overlay } from './Overlay'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Overlay open={open} onClose={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('fade-in relative z-10 flex max-h-modal w-full flex-col overflow-hidden rounded-2xl bg-cream shadow-2xl', wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line/70 px-5 py-4 sm:px-6">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-cream-deep" aria-label="Tutup"><X className="size-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
      </div>
    </Overlay>
  )
}

export default Modal
