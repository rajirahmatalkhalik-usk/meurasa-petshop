/**
 * Formulir permintaan kategori produk dan jenis hewan.
 */

import { useState } from 'react'
import { ImageUploader } from '@/components/product/ImageUploader'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { slugify } from '@/lib/text'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'

function RefImage({ value, onChange, label }: { value?: string; onChange: (v?: string) => void; label: string }) {
  return <div><p className="mb-1.5 text-[13px] font-semibold">{label} (opsional)</p><ImageUploader value={value ? [value] : []} onChange={(v) => onChange(v[0])} max={1} primary={false} label="Unggah gambar referensi" /></div>
}

export function CategoryRequestForm({ onDone }: { onDone: () => void }) {
  const { db, submitCatRequest, activeAnimals } = useStore()
  const [f, setF] = useState({ name: '', animal: '', description: '', reason: '', examples: '', image: undefined as string | undefined })
  const [err, setErr] = useState('')
  const [sending, setSending] = useState(false)
  const slug = slugify(f.name)
  const similar = f.name.trim().length >= 3 ? db.categories.find((c) => c.id === slug || c.name.toLowerCase().includes(f.name.trim().toLowerCase()) || f.name.toLowerCase().includes(c.name.toLowerCase())) : undefined
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (sending) return
    if (f.name.trim().length < 3) return setErr('Nama kategori wajib diisi (min. 3 karakter).')
    if (!f.animal) return setErr('Pilih jenis hewan terkait, atau "Semua hewan" jika kategori bersifat umum.')
    if (f.description.trim().length < 10) return setErr('Deskripsi kategori minimal 10 karakter.')
    if (f.reason.trim().length < 15) return setErr('Alasan pengajuan minimal 15 karakter.')
    if (f.examples.trim().length < 3) return setErr('Isi contoh produk.')
    setSending(true)
    const r = await submitCatRequest({ ...f, name: f.name.trim() })
    setSending(false)
    if (r) return setErr(r)
    onDone()
  }
  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Field label="Nama kategori produk *"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="mis. Camilan & Snack" /></Field>
      {similar && <p className="rounded-xl bg-orange-soft px-3 py-2 text-xs">Kategori serupa sudah ada: <b>{similar.name}</b>. Pastikan permintaan Anda benar-benar berbeda.</p>}
      <Field label="Jenis hewan terkait *"><Select value={f.animal} onChange={(e) => setF({ ...f, animal: e.target.value })}><option value="">Pilih…</option>{activeAnimals.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}<option value="semua">Semua hewan (kategori umum)</option></Select></Field>
      <Field label="Deskripsi kategori *"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Alasan pengajuan *"><Textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      <Field label="Contoh produk *"><Input value={f.examples} onChange={(e) => setF({ ...f, examples: e.target.value })} placeholder="Pisahkan dengan koma" /></Field>
      <RefImage label="Gambar referensi kategori" value={f.image} onChange={(image) => setF({ ...f, image })} />
      <Err e={err} />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Batal</Button><Button loading={sending}>Kirim Permintaan</Button></div>
    </form>
  )
}

export function AnimalRequestForm({ onDone }: { onDone: () => void }) {
  const { db, submitAnimalRequest } = useStore()
  const [f, setF] = useState({ name: '', altNames: '', description: '', reason: '', examples: '', image: undefined as string | undefined })
  const [err, setErr] = useState('')
  const [sending, setSending] = useState(false)
  const n = f.name.trim().toLowerCase()
  const similar = n.length >= 3 ? db.animals.find((a) => a.id === slugify(f.name) || a.name.toLowerCase().includes(n) || n.includes(a.name.toLowerCase())) : undefined
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (sending) return
    if (f.name.trim().length < 3) return setErr('Nama jenis hewan wajib diisi (min. 3 karakter).')
    if (f.description.trim().length < 10) return setErr('Deskripsi jenis hewan minimal 10 karakter.')
    if (f.reason.trim().length < 15) return setErr('Alasan penambahan minimal 15 karakter.')
    if (f.examples.trim().length < 3) return setErr('Isi contoh produk atau kebutuhan perawatan.')
    setSending(true)
    const r = await submitAnimalRequest({ ...f, name: f.name.trim(), altNames: f.altNames.trim() || undefined })
    setSending(false)
    if (r) return setErr(r)
    onDone()
  }
  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Field label="Nama jenis hewan *"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="mis. Kura-kura Air" /></Field>
      {similar && <p className="rounded-xl bg-orange-soft px-3 py-2 text-xs">Jenis hewan serupa sudah terdaftar: <b>{similar.name}</b>.</p>}
      <Field label="Nama umum / alternatif (opsional)"><Input value={f.altNames} onChange={(e) => setF({ ...f, altNames: e.target.value })} /></Field>
      <Field label="Deskripsi jenis hewan *"><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Alasan penambahan *"><Textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
      <Field label="Contoh produk / kebutuhan perawatan *"><Input value={f.examples} onChange={(e) => setF({ ...f, examples: e.target.value })} placeholder="Pisahkan dengan koma" /></Field>
      <RefImage label="Gambar referensi hewan" value={f.image} onChange={(image) => setF({ ...f, image })} />
      <p className="text-xs text-muted">Jenis hewan baru tidak tampil di katalog sebelum disetujui admin. Kebijakan toko: anjing tidak tersedia.</p>
      <Err e={err} />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Batal</Button><Button loading={sending}>Kirim Permintaan</Button></div>
    </form>
  )
}
