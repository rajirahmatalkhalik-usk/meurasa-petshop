import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ProductImage } from '@/components/product/ProductImage'
import { Card } from '@/components/ui'
import { rp, tgl } from '@/lib/format'
import { SalesChart } from '@/pages/dashboard/components/SalesChart'
import { Stat } from '@/pages/dashboard/components/StatCard'
import { growthText, useSalesStats } from '@/pages/dashboard/hooks/useSalesStats'
import { useStore } from '@/store'

export function Reports() {
  const { db, product } = useStore()
  const byCat = db.categories.map((c) => ({ name: c.name.split(' ')[0], total: db.products.filter((p) => p.category === c.id).reduce((a, p) => a + p.sold * p.price, 0) }))
  const top = [...db.products].sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 6)
  const sales = useSalesStats(30)
  const s = sales.data
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Penjualan 30 hari" value={s ? rp(s.revenue) : '—'} sub={growthText(s)} /><Stat label="Jumlah transaksi" value={s ? String(s.orders) : '—'} /><Stat label="Rata-rata per transaksi" value={s ? rp(s.avgOrder) : '—'} /></div>
      <Card className="p-5"><p className="mb-4 font-bold">Tren penjualan harian{s ? ` · ${tgl(s.from)} – ${tgl(s.to)}` : ''}</p><SalesChart state={sales} /></Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5"><p className="mb-4 font-bold">Omzet kumulatif per kategori</p>
          <ResponsiveContainer width="100%" height={260}><BarChart data={byCat} layout="vertical" margin={{ left: 10 }}><CartesianGrid stroke="#e6dfcc" horizontal={false} /><XAxis type="number" tickFormatter={(v) => `${(v / 1e6).toFixed(0)}jt`} tick={{ fontSize: 11, fill: '#5f6b62' }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#1f2b23' }} axisLine={false} tickLine={false} width={80} /><Tooltip formatter={(v) => rp(Number(v))} contentStyle={{ borderRadius: 12, border: '1px solid #e6dfcc', fontSize: 12 }} /><Bar dataKey="total" fill="#3e6b4f" radius={[0, 6, 6, 0]} barSize={16} /></BarChart></ResponsiveContainer>
        </Card>
        <Card className="p-5"><p className="mb-4 font-bold">Produk terlaris</p>
          <ol className="space-y-3">{top.map((p, i) => <li key={p.id} className="flex items-center gap-3 text-sm"><span className="w-5 font-bold text-muted tabular-nums">{i + 1}</span><ProductImage p={product(p.id)!} className="size-9 rounded-lg" /><span className="flex-1 truncate">{p.name}</span><span className="text-muted tabular-nums">{p.sold}×</span><span className="w-28 text-right font-semibold tabular-nums">{rp(p.sold * p.price)}</span></li>)}</ol>
        </Card>
      </div>
    </div>
  )
}

export default Reports
