import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button, Card, Empty, Input, Select, StatusBadge, Table, Td } from '@/components/ui'
import { STATUS_LABEL } from '@/constants'
import { rp, tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type OrderStatus } from '@/types'

export function OrdersTable({ base, filter }: { base: string; filter?: OrderStatus[] }) {
  const { db, orderTotal } = useStore()
  const [s, setS] = useState<string>('semua')
  const [q, setQ] = useState('')
  const list = db.orders.filter((o) => (!filter || filter.includes(o.status)) && (s === 'semua' || o.status === s) && o.id.toLowerCase().includes(q.toLowerCase()))
  return (
    <Card>
      <div className="flex flex-wrap gap-3 border-b border-line p-4">
        <div className="relative w-full md:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input className="h-10 pl-9" placeholder="Cari no. pesanan" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!filter && <Select className="h-10 w-48" value={s} onChange={(e) => setS(e.target.value)}><option value="semua">Semua status</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>}
      </div>
      {list.length ? (
        <Table head={['No. pesanan', 'Pembeli', 'Tanggal', 'Pembayaran', 'Total', 'Status', '']}>
          {list.map((o) => {
            const u = db.users.find((x) => x.id === o.userId)
            const a = db.addresses.find((x) => x.id === o.addressId)
            return (
              <tr key={o.id} className="hover:bg-cream/60">
                <Td className="font-semibold">{o.id}</Td><Td>{u?.name}<span className="block text-xs text-muted">{a?.district}, {a?.city}</span></Td>
                <Td className="text-muted">{tgl(o.createdAt)}</Td><Td className="text-muted">{o.payment.split(' (')[0]}</Td>
                <Td className="font-semibold tabular-nums">{rp(orderTotal(o))}</Td><Td><StatusBadge s={o.status} /></Td>
                <Td><Button size="sm" variant="outline" onClick={() => go(`${base}/${o.id}`)}>Detail</Button></Td>
              </tr>
            )
          })}
        </Table>
      ) : <div className="p-6"><Empty title="Tidak ada pesanan" text="Belum ada pesanan yang cocok dengan filter." /></div>}
    </Card>
  )
}

export default OrdersTable
