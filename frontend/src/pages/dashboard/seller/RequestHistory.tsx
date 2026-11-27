import { Card } from '@/components/ui'
import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'
import { ReqBadge } from '@/pages/dashboard/components/RequestBadge'
import { type RequestStatus } from '@/types'

type HistItem = { id: number; name: string; createdAt: string; status: RequestStatus; adminNote?: string; sub: string; image?: string }

export function RequestHistory({ title, items, empty }: { title: string; items: HistItem[]; empty: string }) {
  return (
    <Card><p className="border-b border-line p-4 font-bold">{title} ({items.length})</p>
      {!items.length ? <p className="p-5 text-sm text-muted">{empty}</p> :
        <div className="divide-y divide-line">{items.map((r) => (
          <div key={r.id} className="flex gap-3 p-4 text-sm">
            {r.image && <img src={r.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="flex justify-between gap-2"><b>{r.name}</b><ReqBadge s={r.status} /></p>
              <p className="mt-0.5 text-xs text-muted">#{r.id} · {tgl(r.createdAt, true)} · {r.sub}</p>
              {r.adminNote && <p className={cx('mt-2 rounded-lg px-3 py-2 text-xs', r.status === 'ditolak' ? 'bg-danger/10 text-danger' : 'bg-cream')}>{r.status === 'ditolak' ? 'Alasan penolakan' : 'Catatan admin'}: {r.adminNote}</p>}
            </div>
          </div>))}</div>}
    </Card>
  )
}

export default RequestHistory
