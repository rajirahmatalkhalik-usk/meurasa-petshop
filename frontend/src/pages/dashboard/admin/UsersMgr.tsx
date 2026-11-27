import { useState } from 'react'
import { UserDetail } from './UserDetail'
import { Badge, Button, Card, Table, Td } from '@/components/ui'
import { tgl } from '@/lib/format'
import { SearchBox } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'

export function UsersMgr() {
  const { db } = useStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const list = db.users.filter((u) => u.role !== 'penjual' && (u.name + u.email).toLowerCase().includes(q.toLowerCase()))
  return (
    <Card>
      <div className="border-b border-line p-4"><SearchBox value={q} onChange={setQ} placeholder="Cari nama atau email" /></div>
      <Table head={['Nama', 'Peran', 'Telepon', 'Bergabung', 'Status', '']}>
        {list.map((u) => (
          <tr key={u.id} className="hover:bg-cream/60"><Td><b>{u.name}</b><span className="block text-xs text-muted">{u.email}</span></Td><Td><Badge tone={u.role === 'admin' ? 'ink' : 'muted'}>{u.role}</Badge></Td>
            <Td className="text-muted">{u.phone}</Td><Td className="text-muted">{tgl(u.joined)}</Td>
            <Td><Badge tone={u.status === 'aktif' ? 'sage' : 'danger'}>{u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge></Td>
            <Td><Button size="sm" variant="outline" onClick={() => setOpen(u.id)}>Detail</Button></Td></tr>
        ))}
      </Table>
      {open && <UserDetail id={open} onClose={() => setOpen(null)} />}
    </Card>
  )
}

export default UsersMgr
