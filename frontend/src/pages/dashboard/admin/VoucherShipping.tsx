import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Modal, Select, Table, Td, Toggle } from '@/components/ui'
import { rp } from '@/lib/format'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'
import { type District, type ShipConfig, type Voucher } from '@/types'

const blankV = (): Voucher => ({ id: 0, code: '', type: 'nominal', value: 0, minSpend: 0, start: new Date().toISOString().slice(0, 10), end: '2026-12-31', active: true, used: 0, desc: '' })

export function VoucherShipping() {
  const { db, saveVoucher, setShipping } = useStore()
  const [v, setV] = useState<Voucher | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [cfg, setCfg] = useState<ShipConfig>(db.shipping)
  const [nd, setNd] = useState<District>({ name: '', city: 'Aceh Besar', lat: 5.5, lng: 95.33, zone: 'sekitar', sameday: false })
  const dirty = JSON.stringify(cfg) !== JSON.stringify(db.shipping)
  const setM = (i: number, k: string, val: number) => setCfg({ ...cfg, methods: cfg.methods.map((m, j) => (j === i ? { ...m, [k]: val } : m)) })
  const setD = (i: number, d: Partial<District>) => setCfg({ ...cfg, districts: cfg.districts.map((x, j) => (j === i ? { ...x, ...d } : x)) })
  const saveV = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null)
    if (!/^[A-Z0-9]{4,16}$/.test(v!.code)) return setErr('Kode 4–16 huruf kapital/angka.')
    if (v!.value <= 0 || (v!.type === 'persen' && v!.value > 90)) return setErr('Nilai diskon tidak valid (persen maks. 90).')
    if (v!.end < v!.start) return setErr('Tanggal berakhir harus setelah tanggal mulai.')
    const r = await saveVoucher(v!); if (r) setErr(r); else setV(null)
  }
  const saveCfg = () => {
    for (const m of cfg.methods) if (m.min > m.max) return setErr(`Tarif minimum ${m.name} melebihi maksimum.`)
    setErr(null); setShipping(cfg)
  }
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center justify-between border-b border-line p-4"><p className="font-bold">Voucher</p><Button size="sm" onClick={() => { setV(blankV()); setErr(null) }}><Plus className="size-3.5" />Tambah voucher</Button></div>
        <Table head={['Kode', 'Jenis', 'Nilai', 'Min. belanja', 'Berlaku', 'Pemakaian', 'Status', '']}>
          {db.vouchers.map((x) => (
            <tr key={x.id}><Td className="font-bold">{x.code}</Td><Td className="text-muted">{x.type === 'persen' ? 'Persentase' : 'Nominal'}</Td><Td className="tabular-nums">{x.type === 'persen' ? `${x.value}%${x.maxDiscount ? ` (maks. ${rp(x.maxDiscount)})` : ''}` : rp(x.value)}</Td>
              <Td className="tabular-nums">{rp(x.minSpend)}</Td><Td className="whitespace-nowrap text-xs text-muted">{x.start} – {x.end}</Td><Td className="tabular-nums">{x.used}{x.limit !== undefined && ` / ${x.limit}`}</Td>
              <Td><Badge tone={x.active ? 'sage' : 'muted'}>{x.active ? 'Aktif' : 'Nonaktif'}</Badge></Td><Td><Button size="sm" variant="ghost" onClick={() => { setV(x); setErr(null) }}>Ubah</Button></Td></tr>
          ))}
        </Table>
      </Card>
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">Tarif & wilayah pengiriman <Badge tone="orange">Simulasi</Badge></p><p className="text-xs text-muted">Satu sumber konfigurasi untuk checkout, detail produk, dan halaman Tentang Kami.</p></div>
          <div className="flex gap-2"><Button size="sm" variant="outline" disabled={!dirty} onClick={() => setCfg(db.shipping)}>Batalkan</Button><Button size="sm" disabled={!dirty} onClick={saveCfg}>Simpan konfigurasi</Button></div></div>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field label="Faktor volumetrik (cm³/kg)"><Input type="number" value={cfg.volumetricDivisor} onChange={(e) => setCfg({ ...cfg, volumetricDivisor: Math.max(1000, +e.target.value) })} /></Field>
          <Field label="Biaya paket tambahan (Rp)"><Input type="number" value={cfg.extraPackageFee} onChange={(e) => setCfg({ ...cfg, extraPackageFee: +e.target.value })} /></Field>
          <Field label="Batas jam same day (WIB)"><Input type="number" min={8} max={22} value={cfg.sameDayCutoff} onChange={(e) => setCfg({ ...cfg, sameDayCutoff: +e.target.value })} /></Field>
        </div>
        <Table head={['Metode', 'Dasar', '/km', '/kg', 'Min', 'Maks']}>
          {cfg.methods.filter((m) => m.id !== 'ambil').map((m) => { const i = cfg.methods.indexOf(m); return (
            <tr key={m.id}><Td className="font-semibold">{m.name}</Td>{(['base', 'perKm', 'perKg', 'min', 'max'] as const).map((k) => <Td key={k}><Input type="number" className="h-9 w-24" value={m[k]} onChange={(e) => setM(i, k, +e.target.value)} /></Td>)}</tr>
          ) })}
        </Table>
        <p className="mb-2 mt-6 text-sm font-bold">Wilayah ({cfg.districts.length})</p>
        <Table head={['Kecamatan', 'Kota/Kab.', 'Zona', 'Same day', '']}>
          {cfg.districts.map((d, i) => (
            <tr key={d.name}><Td className="font-semibold">{d.name}</Td><Td className="text-muted">{d.city}</Td>
              <Td><Select className="h-9 w-48" value={d.zone} onChange={(e) => setD(i, { zone: e.target.value as District['zone'] })}><option value="banda">Banda Aceh</option><option value="sekitar">Sekitar Banda Aceh</option><option value="luar">Di luar cakupan</option></Select></Td>
              <Td><Toggle label="Same day" on={d.sameday} onChange={(on) => setD(i, { sameday: on })} /></Td>
              <Td>{!db.addresses.some((a) => a.district === d.name) && <Button size="sm" variant="ghost" className="text-danger" onClick={() => setCfg({ ...cfg, districts: cfg.districts.filter((_, j) => j !== i) })}>Hapus</Button>}</Td></tr>
          ))}
        </Table>
        <div className="mt-4 grid gap-2 rounded-xl border border-dashed border-line p-3 sm:grid-cols-[1fr_140px_100px_100px_auto]">
          <Input placeholder="Nama kecamatan baru" value={nd.name} onChange={(e) => setNd({ ...nd, name: e.target.value })} />
          <Select value={nd.city} onChange={(e) => setNd({ ...nd, city: e.target.value as District['city'] })}><option>Banda Aceh</option><option>Aceh Besar</option></Select>
          <Input type="number" step="0.001" value={nd.lat} onChange={(e) => setNd({ ...nd, lat: +e.target.value })} aria-label="Lintang" />
          <Input type="number" step="0.001" value={nd.lng} onChange={(e) => setNd({ ...nd, lng: +e.target.value })} aria-label="Bujur" />
          <Button variant="outline" disabled={nd.name.trim().length < 3 || cfg.districts.some((d) => d.name.toLowerCase() === nd.name.trim().toLowerCase())} onClick={() => { setCfg({ ...cfg, districts: [...cfg.districts, { ...nd, name: nd.name.trim() }] }); setNd({ ...nd, name: '' }) }}>Tambah</Button>
        </div>
        <div className="mt-3"><Err e={err} /></div>
      </Card>
      <Modal wide open={!!v} onClose={() => setV(null)} title={v?.id ? `Ubah voucher ${v.code}` : 'Voucher baru'}>
        {v && <form className="grid gap-4 md:grid-cols-2" onSubmit={saveV}>
          <Field label="Kode unik"><Input value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="Jenis diskon"><Select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as Voucher['type'] })}><option value="nominal">Nominal (Rp)</option><option value="persen">Persentase (%)</option></Select></Field>
          <Field label={v.type === 'persen' ? 'Nilai (%)' : 'Nilai (Rp)'}><Input type="number" value={v.value || ''} onChange={(e) => setV({ ...v, value: +e.target.value })} /></Field>
          <Field label="Minimum pembelian (Rp)"><Input type="number" value={v.minSpend} onChange={(e) => setV({ ...v, minSpend: +e.target.value })} /></Field>
          {v.type === 'persen' && <Field label="Maksimal diskon (Rp)"><Input type="number" value={v.maxDiscount ?? ''} onChange={(e) => setV({ ...v, maxDiscount: e.target.value ? +e.target.value : undefined })} /></Field>}
          <Field label="Batas penggunaan (kosongkan = tanpa batas)"><Input type="number" value={v.limit ?? ''} onChange={(e) => setV({ ...v, limit: e.target.value ? +e.target.value : undefined })} /></Field>
          <Field label="Mulai"><Input type="date" value={v.start} onChange={(e) => setV({ ...v, start: e.target.value })} /></Field>
          <Field label="Berakhir"><Input type="date" value={v.end} onChange={(e) => setV({ ...v, end: e.target.value })} /></Field>
          <div className="md:col-span-2"><Field label="Deskripsi / S&K singkat"><Input value={v.desc} onChange={(e) => setV({ ...v, desc: e.target.value })} /></Field></div>
          <div className="flex items-center gap-3"><Toggle label="Aktif" on={v.active} onChange={(on) => setV({ ...v, active: on })} /><span className="text-sm">{v.active ? 'Aktif' : 'Nonaktif'}</span></div>
          <div className="md:col-span-2"><Err e={err} /></div>
          <div className="flex justify-end gap-2 md:col-span-2"><Button type="button" variant="outline" onClick={() => setV(null)}>Batal</Button><Button><Check className="size-4" />Simpan voucher</Button></div>
        </form>}
      </Modal>
    </div>
  )
}

export default VoucherShipping
