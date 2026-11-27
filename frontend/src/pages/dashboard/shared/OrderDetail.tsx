/**
 * Detail pesanan + ubah status (penjual & admin).
 */

import { useState } from 'react'
import { ProductImage } from '@/components/product/ProductImage'
import { Button, Card, Empty, Input, StatusBadge } from '@/components/ui'
import { STATUS_FLOW, STATUS_LABEL } from '@/constants'
import { rp, tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function OrderAdmin({ id, back }: { id: string; back: string }) {
  const { db, product, orderTotal, setOrderStatus } = useStore()
  const o = db.orders.find((x) => x.id === id)
  const [resi, setResi] = useState('')
  if (!o) return <Empty title="Pesanan tidak ditemukan" text="" />
  const u = db.users.find((x) => x.id === o.userId)
  const a = db.addresses.find((x) => x.id === o.addressId)
  const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1]
  return (
    <div className="space-y-6">
      <button onClick={() => go(back)} className="text-sm text-muted hover:text-sage">← Kembali</button>
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-extrabold">{o.id}</h2><StatusBadge s={o.status} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="divide-y divide-line">
          {o.items.map((it) => { const p = product(it.productId); return p && <div key={it.productId} className="flex items-center gap-3 p-4"><ProductImage p={p} className="size-14 rounded-lg" /><span className="flex-1 text-sm"><b>{p.name}</b><span className="block text-xs text-muted">{p.sku} · {rp(it.price)} × {it.qty}</span></span><span className="font-semibold tabular-nums">{rp(it.price * it.qty)}</span></div> })}
          <div className="flex justify-between p-4 text-sm"><span className="text-muted">Ongkir · {o.courier}</span><span>{o.shipping ? rp(o.shipping) : 'Gratis'}</span></div>
          <div className="flex justify-between p-4 font-extrabold"><span>Total</span><span className="tabular-nums">{rp(orderTotal(o))}</span></div>
        </Card>
        <div className="space-y-4">
          <Card className="p-5 text-sm"><p className="font-bold">Pembeli</p><p className="mt-1 text-muted">{u?.name} · {u?.phone}<br />{a?.street}, {a?.district}, {a?.city} {a?.postal}</p><p className="mt-3 font-bold">Pembayaran</p><p className="text-muted">{o.payment}</p></Card>
          <Card className="p-5">
            <p className="mb-3 font-bold">Tindakan</p>
            {o.status === 'menunggu_pembayaran' && <p className="text-sm text-muted">Menunggu pembeli menyelesaikan simulasi pembayaran.</p>}
            {next && o.status !== 'menunggu_pembayaran' && next !== 'dikirim' && next !== 'selesai' && <Button className="w-full" onClick={() => setOrderStatus(o.id, next)}>Tandai {STATUS_LABEL[next]}</Button>}
            {next === 'dikirim' && <div className="space-y-2"><Input placeholder="No. resi, mis. MRK26100101" value={resi} onChange={(e) => setResi(e.target.value)} /><Button className="w-full" disabled={resi.length < 6} onClick={() => setOrderStatus(o.id, 'dikirim', resi)}>Kirim pesanan</Button></div>}
            {o.status === 'dikirim' && <Button className="w-full" variant="outline" onClick={() => setOrderStatus(o.id, 'selesai')}>Tandai selesai (diterima)</Button>}
            {['menunggu_pembayaran', 'diproses'].includes(o.status) && <Button variant="danger" className="mt-2 w-full" onClick={() => setOrderStatus(o.id, 'dibatalkan')}>Batalkan pesanan</Button>}
            {['selesai', 'dibatalkan'].includes(o.status) && <p className="text-sm text-muted">Pesanan sudah final.</p>}
          </Card>
          <Card className="p-5"><p className="mb-3 font-bold">Riwayat</p><ol className="space-y-3 text-sm">{[...o.timeline].reverse().map((t, i) => <li key={i}><b>{t.status}</b><span className="block text-xs text-muted">{tgl(t.at, true)}</span></li>)}</ol></Card>
        </div>
      </div>
    </div>
  )
}

export default OrderAdmin
