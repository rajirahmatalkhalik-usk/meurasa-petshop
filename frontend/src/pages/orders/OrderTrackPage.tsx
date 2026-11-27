/**
 * Lacak pesanan — URL: #/pesanan/:id
 */

import { Check, MessageSquarePlus, Truck } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductImage } from '@/components/product/ProductImage'
import { Button, Card, Empty, StatusBadge } from '@/components/ui'
import { STATUS_FLOW, STATUS_LABEL } from '@/constants'
import { cx } from '@/lib/cx'
import { rp, tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function OrderTrack({ id }: { id: string }) {
  const { db, product, orderTotal, setOrderStatus, user } = useStore()
  const o = db.orders.find((x) => x.id === id && x.userId === user?.id)
  if (!o) return <Wrap className="py-20"><Empty title="Pesanan tidak ditemukan" text="" /></Wrap>
  const a = db.addresses.find((x) => x.id === o.addressId)
  const idx = STATUS_FLOW.indexOf(o.status)
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Pesanan saya', '/pesanan'], [o.id]]} />
      <div className="mb-8 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">{o.id}</h1><StatusBadge s={o.status} /></div>
      {o.status !== 'dibatalkan' && (
        <Card className="mb-6 p-6">
          <div className="grid grid-cols-5 gap-2">
            {STATUS_FLOW.map((s, i) => (
              <div key={s} className="text-center">
                <div className="relative flex items-center justify-center">
                  {i > 0 && <div className={cx('absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2', i <= idx ? 'bg-sage' : 'bg-line')} />}
                  <span className={cx('relative z-10 grid size-9 place-items-center rounded-full text-xs font-bold', i <= idx ? 'bg-sage text-cream' : 'bg-cream-deep text-muted')}>{i < idx ? <Check className="size-4" /> : i + 1}</span>
                </div>
                <p className={cx('mt-2 text-[11px] font-semibold md:text-xs', i <= idx ? 'text-ink' : 'text-muted')}>{STATUS_LABEL[s]}</p>
              </div>
            ))}
          </div>
          {o.resi && <p className="mt-5 rounded-xl bg-cream px-4 py-3 text-sm"><Truck className="mr-2 inline size-4 text-sage" />No. resi <b>{o.resi}</b> · {o.courier}</p>}
        </Card>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <p className="mb-4 font-bold">Riwayat status</p>
          <ol className="space-y-5 border-l-2 border-line pl-5">
            {[...o.timeline].reverse().map((t, i) => (
              <li key={i} className="relative"><span className={cx('absolute -left-[27px] top-1 size-3 rounded-full ring-4 ring-white', i === 0 ? 'bg-orange' : 'bg-sage')} />
                <p className="text-sm font-semibold">{t.status}</p><p className="text-sm text-muted">{t.note}</p><p className="text-xs text-muted">{tgl(t.at, true)}</p></li>
            ))}
          </ol>
        </Card>
        <div className="space-y-4">
          <Card className="p-5 text-sm"><p className="mb-2 font-bold">Alamat</p>{a ? <p className="text-muted">{a.recipient} · {a.phone}<br />{a.street}, {a.district}, {a.city} {a.postal}</p> : '—'}</Card>
          <Card className="divide-y divide-line">
            {o.items.map((it) => { const p = product(it.productId); return p && <div key={it.productId} className="flex items-center gap-3 p-3"><ProductImage p={p} className="size-12 rounded-lg" /><button onClick={() => go(`/produk/${p.id}`)} className="flex-1 text-left text-sm hover:text-sage">{p.name} <span className="text-muted">× {it.qty}</span></button><span className="text-sm tabular-nums">{rp(it.price * it.qty)}</span></div> })}
            {!!o.discount && <div className="flex justify-between p-3 text-sm"><span className="text-muted">Diskon voucher {o.voucher}</span><span className="tabular-nums text-sage">−{rp(o.discount)}</span></div>}
            <div className="flex justify-between p-3 text-sm"><span className="text-muted">Ongkir · {o.courier}{o.shipNote && <span className="block text-xs">{o.shipNote}</span>}</span><span className="tabular-nums">{o.shipping ? rp(o.shipping) : 'Gratis'}</span></div>
            <div className="flex justify-between p-3 text-sm"><span className="text-muted">Pembayaran</span><span>{o.payment}</span></div>
            <div className="flex justify-between p-3 font-bold"><span>Total</span><span className="tabular-nums">{rp(orderTotal(o))}</span></div>
          </Card>
          {user?.role === 'pembeli' && o.status === 'dikirim' && <Button className="w-full" onClick={() => setOrderStatus(o.id, 'selesai')}>Pesanan sudah diterima</Button>}
          {user?.role === 'pembeli' && o.status === 'menunggu_pembayaran' && <Button variant="accent" className="w-full" onClick={() => go(`/bayar/${o.id}`)}>Lanjutkan pembayaran</Button>}
          {user?.role === 'pembeli' && o.status === 'selesai' && <Button className="w-full" onClick={() => go(`/pesanan?ulas=${o.id}`)}><MessageSquarePlus className="size-4" />Ulas Produk</Button>}
        </div>
      </div>
    </Wrap>
  )
}

export default OrderTrack
