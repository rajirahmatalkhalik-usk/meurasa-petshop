import { AlertCircle, Loader2 } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { rp, tgl } from '@/lib/format'
import { type SalesState } from '@/pages/dashboard/hooks/useSalesStats'

export function SalesChart({ state, height = 260 }: { state: SalesState; height?: number }) {
  const { data, loading, error, retry } = state
  if (!data) {
    return (
      <div className="grid place-items-center text-sm text-muted" style={{ height }}>
        {error
          ? <div className="text-center"><p className="flex items-center justify-center gap-2 text-danger"><AlertCircle className="size-4" />{error}</p><button className="mt-2 font-semibold text-sage hover:underline" onClick={retry}>Coba lagi</button></div>
          : loading && <span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />Memuat grafik…</span>}
      </div>
    )
  }
  if (!data.series.some((d) => d.total > 0)) return <div className="grid place-items-center text-sm text-muted" style={{ height }}>Belum ada penjualan pada periode ini.</div>
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data.series} margin={{ left: 0, right: 8, top: 8 }}>
        <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3e6b4f" stopOpacity={0.25} /><stop offset="1" stopColor="#3e6b4f" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke="#e6dfcc" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d) => new Date(d).getUTCDate().toString()} tick={{ fontSize: 11, fill: '#5f6b62' }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}jt`} tick={{ fontSize: 11, fill: '#5f6b62' }} axisLine={false} tickLine={false} width={44} />
        <Tooltip formatter={(v) => rp(Number(v))} labelFormatter={(d) => tgl(String(d))} contentStyle={{ borderRadius: 12, border: '1px solid #e6dfcc', fontSize: 12 }} />
        <Area dataKey="total" name="Penjualan" stroke="#3e6b4f" strokeWidth={2} fill="url(#g)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export default SalesChart
