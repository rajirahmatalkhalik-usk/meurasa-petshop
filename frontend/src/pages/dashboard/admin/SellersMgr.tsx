/**
 * Kelola toko, staf, hak akses, dan pengalihan kepemilikan.
 */

import { useState } from 'react'
import { ArrowRightLeft, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react'
import { UserDetail } from './UserDetail'
import { Badge, Button, Card, Checkbox, Field, Input, Modal, Select, Table, Td } from '@/components/ui'
import { PERMS, STAFF_ROLE_LABEL } from '@/constants'
import { maskEmail } from '@/lib/text'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'
import { type StaffRole, type User } from '@/types'

function PermsEditor({ role, perms, onRole, onPerms, ownerLocked }: { role: StaffRole; perms: string[]; onRole: (r: StaffRole) => void; onPerms: (p: string[]) => void; ownerLocked?: boolean }) {
  return (
    <div className="space-y-3">
      <Field label="Peran"><Select value={role} disabled={ownerLocked} onChange={(e) => onRole(e.target.value as StaffRole)}>{(Object.keys(STAFF_ROLE_LABEL) as StaffRole[]).filter((r) => ownerLocked || r !== 'pemilik').map((r) => <option key={r} value={r}>{STAFF_ROLE_LABEL[r]}</option>)}</Select></Field>
      <div><p className="mb-1.5 text-[13px] font-semibold">Hak akses</p><div className="grid gap-2 sm:grid-cols-2">{PERMS.map(([k, l]) => <Checkbox key={k} on={perms.includes(k)} disabled={ownerLocked} onChange={() => onPerms(perms.includes(k) ? perms.filter((x) => x !== k) : [...perms, k])} label={l} />)}</div></div>
      {ownerLocked && <p className="text-xs text-muted">Pemilik memiliki seluruh akses. Ubah melalui pengalihan kepemilikan.</p>}
    </div>
  )
}

export function SellersMgr() {
  const { db, addStaff, updateStaff, removeStaff, transferOwnership, setUserStatus, isOwner } = useStore()
  const [detail, setDetail] = useState<number | null>(null)
  const [edit, setEdit] = useState<User | null>(null)
  const [ep, setEp] = useState<{ staffRole: StaffRole; perms: string[] }>({ staffRole: 'sekretaris', perms: [] })
  const [add, setAdd] = useState<number | null>(null)
  const [nf, setNf] = useState({ name: '', email: '', phone: '', staffRole: 'sekretaris' as StaffRole, perms: ['pesanan'] as string[] })
  const [del, setDel] = useState<User | null>(null)
  const [tr, setTr] = useState<number | null>(null)
  const [newOwner, setNewOwner] = useState(0)
  const [trOk, setTrOk] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const trShop = db.shops.find((s) => s.id === tr)
  return (
    <div className="space-y-6">
      {db.shops.map((s) => {
        const staff = db.users.filter((u) => u.role === 'penjual' && u.shopId === s.id)
        const owner = staff.find((u) => u.id === s.ownerId)
        return (
          <Card key={s.id}>
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
              <div className="flex-1"><p className="font-bold">{s.name}</p><p className="text-xs text-muted">Pemilik utama: <b className="text-ink">{owner?.name ?? '—'}</b> · {staff.length} akun terhubung</p></div>
              <Button size="sm" variant="outline" onClick={() => { setTr(s.id); setNewOwner(0); setTrOk(false); setErr(null) }}><ArrowRightLeft className="size-3.5" />Alihkan kepemilikan</Button>
              <Button size="sm" onClick={() => { setAdd(s.id); setErr(null); setNf({ name: '', email: '', phone: '', staffRole: 'sekretaris', perms: ['pesanan'] }) }}><Plus className="size-3.5" />Tambah staf</Button>
            </div>
            <Table head={['Nama', 'Peran', 'Hak akses', 'Status', '']}>
              {staff.map((u) => (
                <tr key={u.id} className="hover:bg-cream/60"><Td><b>{u.name}</b><span className="block text-xs text-muted">{u.email}</span></Td>
                  <Td><Badge tone={isOwner(u.id) ? 'ink' : 'muted'}>{u.staffRole ? STAFF_ROLE_LABEL[u.staffRole] : '—'}</Badge></Td>
                  <Td className="max-w-56 text-xs text-muted">{(u.perms ?? []).map((p) => PERMS.find((x) => x[0] === p)?.[1]).join(', ') || '—'}</Td>
                  <Td><Badge tone={u.status === 'aktif' ? 'sage' : 'danger'}>{u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge></Td>
                  <Td><div className="flex flex-wrap gap-1">
                    <Button size="sm" variant="outline" onClick={() => setDetail(u.id)}>Detail</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setEdit(u); setEp({ staffRole: u.staffRole ?? 'sekretaris', perms: u.perms ?? [] }); setErr(null) }}><Pencil className="size-3.5" />Akses</Button>
                    {!isOwner(u.id) && <Button size="sm" variant="ghost" onClick={() => setUserStatus(u.id, u.status === 'aktif' ? 'nonaktif' : 'aktif')}>{u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</Button>}
                    <Button size="sm" variant="ghost" className="text-danger" onClick={() => { setDel(u); setErr(null) }} aria-label="Hapus"><Trash2 className="size-3.5" /></Button>
                  </div></Td></tr>
              ))}
            </Table>
          </Card>
        )
      })}
      {detail && <UserDetail id={detail} onClose={() => setDetail(null)} />}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Peran & akses · ${edit?.name ?? ''}`}>
        {edit && <><PermsEditor role={ep.staffRole} perms={ep.perms} ownerLocked={isOwner(edit.id)} onRole={(r) => setEp({ ...ep, staffRole: r })} onPerms={(p) => setEp({ ...ep, perms: p })} />
          <div className="mt-4"><Err e={err} /></div>
          <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button disabled={isOwner(edit.id)} onClick={async () => { const r = await updateStaff(edit.id, ep); if (r) setErr(r); else setEdit(null) }}>Simpan</Button></div></>}
      </Modal>
      <Modal open={!!add} onClose={() => setAdd(null)} title="Tambah anggota staf">
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setErr(null); if (nf.name.trim().length < 3) return setErr('Nama minimal 3 karakter.'); const r = await addStaff({ ...nf, shopId: add! }); if (r) setErr(r); else setAdd(null) }}>
          <Field label="Nama"><Input value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} /></Field>
          <Field label="Telepon"><Input value={nf.phone} onChange={(e) => setNf({ ...nf, phone: e.target.value })} /></Field>
          <PermsEditor role={nf.staffRole} perms={nf.perms} onRole={(r) => setNf({ ...nf, staffRole: r })} onPerms={(p) => setNf({ ...nf, perms: p })} />
          <p className="text-xs text-muted">Akun baru diminta membuat kata sandi sendiri melalui tautan aktivasi (simulasi).</p>
          <Err e={err} /><Button className="w-full">Tambah staf</Button>
        </form>
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Hapus anggota staf?">
        {del && (isOwner(del.id) ? <><p className="flex gap-2 text-sm"><ShieldAlert className="size-5 shrink-0 text-danger" />{del.name} adalah pemilik toko aktif dan tidak dapat dihapus atau dinonaktifkan. Alihkan kepemilikan ke akun lain yang memenuhi syarat terlebih dahulu.</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Tutup</Button><Button onClick={() => { setDel(null); setTr(del.shopId!); setNewOwner(0); setTrOk(false) }}>Alihkan kepemilikan</Button></div></>
          : <><p className="text-sm text-muted">Akun {del.name} ({maskEmail(del.email)}) akan dihapus dari toko. Tindakan dicatat di log audit.</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Batal</Button><Button variant="danger" onClick={async () => { const r = await removeStaff(del.id); if (r) setErr(r); setDel(null) }}>Hapus</Button></div></>)}
      </Modal>
      <Modal open={!!trShop} onClose={() => setTr(null)} title="Alihkan kepemilikan toko">
        {trShop && (() => {
          const cands = db.users.filter((u) => u.shopId === trShop.id && u.id !== trShop.ownerId && u.status === 'aktif')
          const cur = db.users.find((u) => u.id === trShop.ownerId); const nu = db.users.find((u) => u.id === newOwner)
          return <div className="space-y-4">
            <Field label="Pemilik baru"><Select value={newOwner} onChange={(e) => setNewOwner(+e.target.value)}><option value={0}>Pilih staf aktif…</option>{cands.map((u) => <option key={u.id} value={u.id}>{u.name} — {u.staffRole ? STAFF_ROLE_LABEL[u.staffRole] : ''}</option>)}</Select></Field>
            {!cands.length && <p className="text-sm text-danger">Belum ada staf aktif yang memenuhi syarat. Tambahkan staf terlebih dahulu.</p>}
            {nu && <div className="rounded-xl bg-cream p-3 text-sm"><p className="font-bold">Ringkasan perubahan</p><ul className="mt-1 list-disc pl-5 text-muted"><li>Toko: {trShop.name}</li><li>Pemilik lama: {cur?.name} → menjadi Admin toko</li><li>Pemilik baru: {nu.name} → seluruh hak akses</li><li>Hanya satu pemilik utama aktif per toko</li></ul></div>}
            {nu && <Checkbox on={trOk} onChange={() => setTrOk(!trOk)} label="Saya mengonfirmasi pengalihan ini telah disetujui kedua pihak" />}
            <Err e={err} />
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setTr(null)}>Batal</Button><Button disabled={!nu || !trOk} onClick={async () => { const r = await transferOwnership(trShop.id, newOwner); if (r) setErr(r); else setTr(null) }}>Alihkan kepemilikan</Button></div>
          </div>
        })()}
      </Modal>
    </div>
  )
}

export default SellersMgr
