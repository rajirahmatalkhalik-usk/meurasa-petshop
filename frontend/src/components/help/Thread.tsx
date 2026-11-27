/**
 * Percakapan pesan bantuan (pengguna ↔ admin).
 */

import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'

export function Thread({ t }: { t: { thread: { by: string; name: string; text: string; at: string }[] } }) {
  return (
    <div className="space-y-3">
      {t.thread.map((m, i) => (
        <div key={i} className={cx('max-w-[85%] rounded-2xl px-4 py-3 text-sm', m.by === 'admin' ? 'ml-auto bg-sage text-cream' : 'bg-white border border-line')}>
          <p className={cx('text-xs font-bold', m.by === 'admin' ? 'text-cream/80' : 'text-muted')}>{m.name} · {tgl(m.at, true)}</p>
          <p className="mt-1 whitespace-pre-line">{m.text}</p>
        </div>
      ))}
    </div>
  )
}

export default Thread
