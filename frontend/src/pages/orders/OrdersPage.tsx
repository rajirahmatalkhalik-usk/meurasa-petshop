/**
 * Daftar pesanan pembeli — URL: #/pesanan
 */

import { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductImage } from '@/components/product/ProductImage'
import { ReviewModal } from '@/components/review/ReviewModal'
import { Badge, Button, Card, Empty, StatusBadge } from '@/components/ui'
import { STATUS_FLOW, STATUS_LABEL } from '@/constants'
import { cx } from '@/lib/cx'
import { rp, tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Orders({ reviewFor }: { reviewFor?: string }) {
  const { db, user, product, orderTotal } = useStore()
  const [tab, setTab] = useState<'semua' | string>('semua')
  const [rev, setRev] = useState<string | null>(reviewFor ?? null)
  const mine = db.orders.filter((o) => o.userId === user!.id)
  const list = tab === 'semua' ? mine : mine.filter((o) => o.status === tab)
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], ['Pesanan saya']]} />
      <h1 className="mb-6 text-3xl font-extrabold">Pesanan saya</h1>
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {['semua', ...STATUS_FLOW, 'dibatalkan'].map((s) => (
          <button key={s} onClick={() => setTab(s)} className={cx('shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition', tab === s ? 'bg-ink text-cream' : 'bg-white text-muted hover:text-ink border border-line')}>
            {s === 'semua' ? 'Semua' : STATUS_LABEL[s as keyof typeof STATUS_LABEL]}
          </button>
        ))}
      </div>
      {!list.length ? <Empty title="Belum ada pesanan" text="Pesanan dengan status ini akan muncul di sini." action={<Button onClick={() => go('/produk')}>Mulai belanja</Button>} /> : (
        <div className="space-y-4">
          {list.map((o) => {
            const first = product(o.items[0].productId)
            return (
              <Card key={o.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm"><span><b>{o.id}</b> <span className="text-muted">· {tgl(o.createdAt)}</span></span><StatusBadge s={o.status} /></div>
                <div className="flex flex-wrap items-center gap-4 pt-4">
                  {first && <ProductImage p={first} className="size-16 rounded-xl" />}
                  <div className="flex-1"><p className="font-semibold">{first?.name}</p><p className="text-sm text-muted">{o.items.length > 1 ? `+${o.items.length - 1} produk lainnya` : `${o.items[0].qty} barang`}</p>
                    {o.status === 'selesai' && (() => { const done = o.items.filter((i) => db.reviews.some((r) => r.orderId === o.id && r.productId === i.productId && r.userId === user!.id)).length; return <p className="mt-1 text-xs">{done === o.items.length ? <Badge>Semua produk sudah diulas</Badge> : <Badge tone="orange">{o.items.length - done} produk belum diulas</Badge>}</p> })()}</div>
                  <div className="text-right"><p className="text-xs text-muted">Total</p><p className="font-bold tabular-nums">{rp(orderTotal(o))}</p></div>
                  <div className="flex gap-2">
                    {o.status === 'menunggu_pembayaran' && <Button size="sm" variant="accent" onClick={() => go(`/bayar/${o.id}`)}>Bayar</Button>}
                    {o.status === 'selesai' && <Button size="sm" onClick={() => setRev(o.id)}><MessageSquarePlus className="size-3.5" />Ulas Produk</Button>}
                    <Button size="sm" variant="outline" onClick={() => go(`/pesanan/${o.id}`)}>Detail & lacak</Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {rev && <ReviewModal orderId={rev} onClose={() => setRev(null)} />}
    </Wrap>
  )
}

export default Orders
