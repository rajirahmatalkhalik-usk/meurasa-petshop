import { useState } from 'react'
import { Button, Card, Field, Input } from '@/components/ui'
import { fileToThumb } from '@/lib/image'
import { useStore } from '@/store'

export function ProfilePanel() {
  const { user, updateUser, toast } = useStore()
  const [f, setF] = useState({ name: user!.name, email: user!.email, phone: user!.phone, avatar: user!.avatar })
  const [err, setErr] = useState<Record<string, string>>({})
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.trim().length < 3) er.name = 'Nama minimal 3 karakter.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Format email tidak valid.'
    if (!/^[\d\s+-]{9,16}$/.test(f.phone)) er.phone = 'Nomor telepon 9–16 digit.'
    setErr(er); if (Object.keys(er).length) return toast('Periksa kembali data Anda.', 'err')
    const r = await updateUser({ ...f, name: f.name.trim() })
    if (r) { setErr({ email: r }); toast(r, 'err') }
  }
  const pick = async (file?: File) => {
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Gunakan gambar JPG, PNG, atau WEBP.', 'err')
    if (file.size > 5e6) return toast('Ukuran maksimal 5 MB.', 'err')
    setF({ ...f, avatar: await fileToThumb(file, 240) })
  }
  return (
    <Card className="p-6"><p className="mb-4 font-bold">Data diri</p>
      <form className="grid gap-4 md:grid-cols-2" onSubmit={save} noValidate>
        <div className="flex items-center gap-4 md:col-span-2">
          {f.avatar ? <img src={f.avatar} alt="" className="size-16 rounded-full object-cover" /> : <span className="grid size-16 place-items-center rounded-full bg-sage text-2xl font-extrabold text-cream">{f.name[0] ?? '?'}</span>}
          <div><label className="inline-flex h-8 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-[13px] font-semibold hover:border-sage">Pilih foto<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} /></label>
            {f.avatar && <button type="button" className="ml-3 text-xs text-danger" onClick={() => setF({ ...f, avatar: undefined })}>Hapus foto</button>}
            <p className="mt-1 text-xs text-muted">Foto diperkecil lalu disimpan pada akun Anda di server.</p></div>
        </div>
        <Field label="Nama lengkap" error={err.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Nomor telepon" error={err.phone}><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Email" error={err.email}><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <div className="flex items-end"><Button>Simpan Perubahan</Button></div>
      </form>
      <p className="mt-4 text-xs text-muted">Perubahan disimpan pada akun Anda di server.</p>
    </Card>
  )
}

export default ProfilePanel
