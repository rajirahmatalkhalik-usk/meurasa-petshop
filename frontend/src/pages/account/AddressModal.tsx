import { useState } from 'react'
import { Button, Field, Input, Modal, Select } from '@/components/ui'
import { useStore } from '@/store'
import { type Address } from '@/types'

export function AddressModal({ open, onClose, edit }: { open: boolean; onClose: () => void; edit?: Address }) {
  const { saveAddress, user, db } = useStore()
  const dl = (c: Address['city']) => db.shipping.districts.filter((d) => d.city === c).map((d) => d.name)
  const blank: Address = { id: 0, userId: user?.id ?? 0, label: 'Rumah', recipient: user?.name ?? '', phone: user?.phone ?? '', street: '', district: 'Syiah Kuala', city: 'Banda Aceh', postal: '', primary: false }
  const [f, setF] = useState<Address>(edit ?? blank)
  const [err, setErr] = useState('')
  const set = (k: keyof Address, v: string | boolean) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal open={open} onClose={onClose} title={edit ? 'Ubah alamat' : 'Alamat baru'}>
      <form className="grid grid-cols-2 gap-4" onSubmit={async (e) => { e.preventDefault(); if (!f.street || !f.recipient || !/^\d{5}$/.test(f.postal)) return setErr('Lengkapi penerima, alamat, dan kode pos 5 digit.'); if (!/^[\d\s+-]{9,16}$/.test(f.phone)) return setErr('Nomor telepon tidak valid.'); if (await saveAddress(f)) onClose() }}>
        <Field label="Label"><Input value={f.label} onChange={(e) => set('label', e.target.value)} /></Field>
        <Field label="Penerima"><Input value={f.recipient} onChange={(e) => set('recipient', e.target.value)} /></Field>
        <div className="col-span-2"><Field label="Jalan & gampong"><Input value={f.street} onChange={(e) => set('street', e.target.value)} placeholder="Jl. …, Gampong …" /></Field></div>
        <Field label="Kota/Kabupaten"><Select value={f.city} onChange={(e) => { const c = e.target.value as Address['city']; setF((x) => ({ ...x, city: c, district: dl(c)[0] })) }}><option>Banda Aceh</option><option>Aceh Besar</option></Select></Field>
        <Field label="Kecamatan"><Select value={f.district} onChange={(e) => set('district', e.target.value)}>{dl(f.city).map((d) => <option key={d}>{d}</option>)}</Select></Field>
        <Field label="Kode pos" error={err}><Input value={f.postal} inputMode="numeric" onChange={(e) => set('postal', e.target.value)} /></Field>
        <Field label="Telepon"><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-sage" checked={f.primary} onChange={(e) => set('primary', e.target.checked)} />Jadikan alamat utama</label>
        <Button className="col-span-2">Simpan alamat</Button>
      </form>
    </Modal>
  )
}

export default AddressModal
