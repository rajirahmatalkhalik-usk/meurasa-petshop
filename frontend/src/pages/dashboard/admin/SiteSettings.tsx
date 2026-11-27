import { useState } from 'react'
import { Button, Card, Field, Input } from '@/components/ui'
import { useStore } from '@/store'

export function SettingsMgr() {
  const { db, setSettings } = useStore()
  const [f, setF] = useState(db.settings)
  return (
    <div className="grid max-w-3xl gap-6">
      <Card className="p-6"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSettings(f) }}>
        <Field label="Teks banner pengumuman"><Input value={f.banner} onChange={(e) => setF({ ...f, banner: e.target.value })} /></Field>
        <Field label="Minimal belanja gratis ongkir Kurir Meurasa Banda Aceh (Rp)"><Input type="number" value={f.freeShipMin} onChange={(e) => setF({ ...f, freeShipMin: +e.target.value })} /></Field>
        <div className="rounded-xl border border-line p-4">
          <p className="text-sm font-bold">Biaya layanan administrasi akun</p>
          <p className="mt-1 text-xs text-muted">Hanya untuk perubahan email/kata sandi atas permintaan pengguna (verifikasi manual). Pemulihan keamanan selalu tanpa biaya. Isi 0 untuk menggratiskan. Persetujuan & pembayaran hanya disimulasikan.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Perubahan email (Rp)"><Input type="number" min={0} value={f.serviceFee.email} onChange={(e) => setF({ ...f, serviceFee: { ...f.serviceFee, email: Math.max(0, +e.target.value) } })} /></Field>
            <Field label="Reset/penggantian kata sandi (Rp)"><Input type="number" min={0} value={f.serviceFee.password} onChange={(e) => setF({ ...f, serviceFee: { ...f.serviceFee, password: Math.max(0, +e.target.value) } })} /></Field>
          </div>
        </div>
        <label className="flex items-center justify-between rounded-xl border border-line p-4 text-sm"><span><b>Mode pemeliharaan</b><span className="block text-xs text-muted">Menampilkan pemberitahuan di toko untuk pembeli</span></span><input type="checkbox" className="size-5 accent-sage" checked={f.maintenance} onChange={(e) => setF({ ...f, maintenance: e.target.checked })} /></label>
        <Button>Simpan pengaturan</Button>
      </form></Card>
    </div>
  )
}

export default SettingsMgr
