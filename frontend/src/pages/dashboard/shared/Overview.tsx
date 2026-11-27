import { ProductImage } from '@/components/product/ProductImage'
import { Badge, Button, Card, StatusBadge } from '@/components/ui'
import { rp } from '@/lib/format'
import { SalesChart } from '@/pages/dashboard/components/SalesChart'
import { Stat } from '@/pages/dashboard/components/StatCard'
import { useStats } from '@/pages/dashboard/hooks/useStats'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Overview({ base }: { base: string }) {
  const { db, orderTotal } = useStore()
  const s = useStats()
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Omzet (30 hari)" value={rp(s.revenue)} sub={s.growth} /><Stat label="Pesanan dibayar" value={String(s.paidCount)} />
        <Stat label="Perlu diproses" value={String(s.pending)} tone="orange" /><Stat label="Stok menipis" value={String(s.low.length)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5"><div className="mb-4 flex items-center justify-between"><p className="font-bold">Penjualan 30 hari</p><Button size="sm" variant="ghost" onClick={() => go(`${base}/laporan`)}>Laporan →</Button></div><SalesChart state={s.sales} height={240} /></Card>
        <Card className="p-5"><p className="mb-4 font-bold">Pesanan terbaru</p>
          <div className="space-y-3">{db.orders.slice(0, 5).map((o) => <button key={o.id} onClick={() => go(`${base}/pesanan/${o.id}`)} className="flex w-full items-center justify-between rounded-xl p-2 text-left text-sm hover:bg-cream"><span><b className="block">{o.id}</b><span className="text-xs text-muted">{db.users.find((u) => u.id === o.userId)?.name} · {rp(orderTotal(o))}</span></span><StatusBadge s={o.status} /></button>)}</div>
        </Card>
      </div>
      <Card className="p-5"><p className="mb-3 font-bold">Stok menipis</p>
        {s.low.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{s.low.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-xl border border-line p-3"><ProductImage p={p} className="size-11 rounded-lg" /><span className="flex-1 text-sm font-semibold leading-tight">{p.name}</span><Badge tone={p.stock ? 'orange' : 'danger'}>{p.stock}</Badge></div>)}</div> : <p className="text-sm text-muted">Semua stok aman.</p>}
      </Card>
    </div>
  )
}

export default Overview
