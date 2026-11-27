/**
 * Pesanan berhasil — URL: #/pesanan/:id/sukses
 */

import { Check } from 'lucide-react'
import { Wrap } from '@/components/layout/PageWrap'
import { Button, Card, StatusBadge } from '@/components/ui'
import { rp, tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Confirmation({ id }: { id: string }) {
  const { db, orderTotal } = useStore()
  const o = db.orders.find((x) => x.id === id)
  if (!o) return null
  return (
    <Wrap className="fade-in max-w-xl py-12 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-sage text-cream"><Check className="size-8" /></div>
      <h1 className="mt-6 text-3xl font-extrabold">Pesanan diterima!</h1>
      <p className="mt-2 text-muted">{o.payment.startsWith('Bayar di Tempat') ? 'Siapkan uang pas saat kurir tiba.' : 'Pembayaran tercatat. Penjual akan segera memproses pesanan Anda.'}</p>
      <Card className="mt-8 p-5 text-left text-sm">
        <div className="flex justify-between"><span className="text-muted">No. pesanan</span><b>{o.id}</b></div>
        <div className="mt-2 flex justify-between"><span className="text-muted">Tanggal</span><span>{tgl(o.createdAt, true)}</span></div>
        <div className="mt-2 flex justify-between"><span className="text-muted">Pengiriman</span><span>{o.courier}</span></div>
        <div className="mt-2 flex justify-between"><span className="text-muted">Total</span><b className="tabular-nums">{rp(orderTotal(o))}</b></div>
        <div className="mt-2 flex justify-between"><span className="text-muted">Status</span><StatusBadge s={o.status} /></div>
      </Card>
      <div className="mt-6 flex justify-center gap-3"><Button onClick={() => go(`/pesanan/${o.id}`)}>Lacak pesanan</Button><Button variant="outline" onClick={() => go('/produk')}>Belanja lagi</Button></div>
    </Wrap>
  )
}

export default Confirmation
