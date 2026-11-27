import { useState } from 'react'
import { Button, Card, Field, Input, InstagramIcon, Logo, Textarea, TiktokIcon } from '@/components/ui'
import { isUrl } from '@/lib/text'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type Shop } from '@/types'

export function StoreProfile() {
  const { db, user, saveShop, toast } = useStore()
  const s0 = db.shops.find((s) => s.id === user?.shopId) ?? db.shops[0]
  const [f, setF] = useState<Shop>(s0)
  const [err, setErr] = useState<Record<string, string>>({})
  const set = (k: keyof Shop, v: string) => setF({ ...f, [k]: v })
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.trim().length < 3) er.name = 'Nama toko minimal 3 karakter.'
    if (f.address.trim().length < 10) er.address = 'Alamat terlalu pendek.'
    if (!/^[\d\s+-]{7,16}$/.test(f.phone)) er.phone = 'Nomor tidak valid.'
    if (!/^[\d\s+-]{9,16}$/.test(f.wa)) er.wa = 'Nomor WhatsApp tidak valid.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Format email tidak valid.'
    if (!isUrl(f.instagram) || (f.instagram && !/instagram\.com\//.test(f.instagram))) er.instagram = 'Gunakan format https://instagram.com/nama'
    if (!isUrl(f.tiktok) || (f.tiktok && !/tiktok\.com\/@/.test(f.tiktok))) er.tiktok = 'Gunakan format https://tiktok.com/@nama'
    if (!isUrl(f.facebook)) er.facebook = 'URL harus diawali https://'
    setErr(er); if (Object.keys(er).length) return toast('Periksa kembali isian profil toko.', 'err')
    saveShop(f)
  }
  const owner = db.users.find((u) => u.id === s0.ownerId)
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="p-6"><form className="grid gap-4 md:grid-cols-2" onSubmit={save} noValidate>
        <Field label="Nama toko" error={err.name}><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Email" error={err.email}><Input value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <div className="md:col-span-2"><Field label="Deskripsi"><Textarea value={f.description} onChange={(e) => set('description', e.target.value)} /></Field></div>
        <div className="md:col-span-2"><Field label="Alamat toko" error={err.address}><Input value={f.address} onChange={(e) => set('address', e.target.value)} /></Field></div>
        <Field label="Telepon" error={err.phone}><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="WhatsApp" error={err.wa}><Input value={f.wa} onChange={(e) => set('wa', e.target.value)} /></Field>
        <div className="md:col-span-2"><Field label="Jam operasional"><Input value={f.hours} onChange={(e) => set('hours', e.target.value)} /></Field></div>
        <Field label="Instagram" error={err.instagram} hint="URL profil lengkap (opsional)"><Input value={f.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="https://instagram.com/…" /></Field>
        <Field label="TikTok" error={err.tiktok} hint="URL profil lengkap (opsional)"><Input value={f.tiktok} onChange={(e) => set('tiktok', e.target.value)} placeholder="https://tiktok.com/@…" /></Field>
        <div className="md:col-span-2"><Field label="Media sosial lain (opsional)" error={err.facebook}><Input value={f.facebook} onChange={(e) => set('facebook', e.target.value)} placeholder="https://…" /></Field></div>
        <Button className="w-fit">Simpan profil</Button>
      </form></Card>
      <Card className="h-fit p-6 text-center"><Logo variant="vertical" className="mx-auto w-40" /><p className="mt-4 font-bold">{f.name}</p><p className="mt-1 text-sm text-muted">{f.description}</p>
        <div className="mt-4 space-y-1.5 text-left text-xs text-muted">{f.instagram && <p className="flex items-center gap-2"><InstagramIcon className="size-3.5" />{f.instagram.replace('https://', '')}</p>}{f.tiktok && <p className="flex items-center gap-2"><TiktokIcon className="size-3.5" />{f.tiktok.replace('https://', '')}</p>}</div>
        <p className="mt-4 text-xs text-muted">Pemilik: {owner?.name}. Media sosial tampil di footer dan halaman Tentang Kami.</p>
        <Button size="sm" variant="ghost" className="mt-2" onClick={() => go('/tentang')}>Lihat halaman publik →</Button></Card>
    </div>
  )
}

export default StoreProfile
