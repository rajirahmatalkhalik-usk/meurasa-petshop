/**
 * Notifikasi kecil (toast) di pojok layar.
 */

import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { cx } from '@/lib/cx'
import { useStore } from '@/store'

export function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={cx('fade-in flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg', t.tone === 'ok' ? 'bg-ink text-cream' : 'bg-danger text-white')}>
          {t.tone === 'ok' ? <CheckCircle2 className="size-4 shrink-0 text-orange" /> : <AlertCircle className="size-4 shrink-0" />}{t.text}
        </div>
      ))}
    </div>
  )
}

export default Toasts
