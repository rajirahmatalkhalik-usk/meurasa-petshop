import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Badge, Button, Card, Input, Table, Td } from '@/components/ui'
import { useStore } from '@/store'

export function StockManager() {
  const { db, setStock, toast } = useStore()
  const [draft, setDraft] = useState<Record<number, number>>({})
  const list = [...db.products].sort((a, b) => a.stock - b.stock)
  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-line p-4 text-sm"><AlertTriangle className="size-4 text-orange-deep" />{list.filter((p) => p.stock <= 5).length} produk stok menipis (≤ 5)</div>
      <Table head={['Produk', 'SKU', 'Stok saat ini', 'Perbarui', '']}>
        {list.map((p) => (
          <tr key={p.id}><Td className="font-semibold">{p.name}</Td><Td className="text-muted">{p.sku}</Td>
            <Td><Badge tone={p.stock === 0 ? 'danger' : p.stock <= 5 ? 'orange' : 'sage'}>{p.stock} unit</Badge></Td>
            <Td><Input type="number" className="h-9 w-24" value={draft[p.id] ?? p.stock} onChange={(e) => setDraft({ ...draft, [p.id]: +e.target.value })} /></Td>
            <Td><Button size="sm" variant="outline" disabled={draft[p.id] === undefined || draft[p.id] === p.stock} onClick={async () => { if (!(await setStock(p.id, draft[p.id]))) return; toast(`Stok ${p.name} diperbarui`); const { [p.id]: _, ...rest } = draft; setDraft(rest) }}>Simpan</Button></Td></tr>
        ))}
      </Table>
    </Card>
  )
}

export default StockManager
