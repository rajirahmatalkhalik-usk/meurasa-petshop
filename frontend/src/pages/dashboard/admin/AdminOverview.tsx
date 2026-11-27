import { LogItems } from './AuditLog'
import { Button, Card } from '@/components/ui'
import { rp } from '@/lib/format'
import { SalesChart } from '@/pages/dashboard/components/SalesChart'
import { Stat } from '@/pages/dashboard/components/StatCard'
import { useStats } from '@/pages/dashboard/hooks/useStats'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function AdminOverview() {
  const { db } = useStore()
  const s = useStats()
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Pengguna terdaftar" value={String(db.users.length)} /><Stat label="Produk aktif" value={String(db.products.filter((p) => p.status === 'aktif').length)} />
        <Stat label="Total transaksi" value={String(db.orders.length)} /><Stat label="Perlu ditindaklanjuti" value={`${db.reviews.filter((r) => r.status === 'menunggu' || r.status === 'ditinjau').length} ulasan · ${db.tickets.filter((t) => t.status === 'baru').length} pesan`} tone="orange" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5"><p className="mb-4 font-bold">Omzet platform 30 hari · {rp(s.revenue)}</p><SalesChart state={s.sales} height={240} /></Card>
        <Card className="p-5"><div className="mb-3 flex items-center justify-between"><p className="font-bold">Aktivitas terbaru</p><Button size="sm" variant="ghost" onClick={() => go('/admin/log')}>Semua →</Button></div><LogItems n={6} /></Card>
      </div>
    </div>
  )
}

export default AdminOverview
