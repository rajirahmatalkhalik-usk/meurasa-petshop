import { useState } from 'react'
import { Plus } from 'lucide-react'
import { RequestsAdmin } from './RequestsAdmin'
import { ImageUploader } from '@/components/product/ImageUploader'
import { Badge, Button, Card, Field, Input, Modal, Select, Table, Td } from '@/components/ui'
import { img, PLACEHOLDER_IMG } from '@/lib/image'
import { slugify } from '@/lib/text'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'

export function CategoriesMgr() {
  const { db, saveCategory, setCategoryStatus, toast } = useStore()
  const toggle = async (kind: 'categories' | 'animals', id: string, status: 'aktif' | 'nonaktif', moveTo?: string) => { const r = await setCategoryStatus(kind, id, status, moveTo); if (r) toast(r, 'err') }
  const [form, setForm] = useState<{ kind: 'categories' | 'animals'; id: string; name: string; isNew: boolean; blurb?: string; image?: string | null } | null>(null)
  const [off, setOff] = useState<{ kind: 'categories' | 'animals'; id: string } | null>(null)
  const [moveTo, setMoveTo] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const field = (k: 'categories' | 'animals') => (k === 'animals' ? 'animal' : 'category') as 'animal' | 'category'
  const Section = ({ kind, title }: { kind: 'categories' | 'animals'; title: string }) => {
    const list = db[kind] as { id: string; name: string; status: 'aktif' | 'nonaktif'; blurb?: string; image?: string }[]
    const animals = kind === 'animals'
    return (
      <Card>
        <div className="flex items-center justify-between border-b border-line p-4"><p className="font-bold">{title} ({list.length})</p><Button size="sm" onClick={() => { setForm({ kind, id: '', name: '', isNew: true, blurb: '', image: null }); setErr(null) }}><Plus className="size-3.5" />Tambah</Button></div>
        <Table head={animals ? ['Gambar', 'Nama', 'Slug', 'Produk', 'Status', ''] : ['Nama', 'Slug', 'Produk', 'Status', '']}>
          {list.map((c) => (
            <tr key={c.id}>
              {animals && <Td>{img(c.image)
                ? <img src={img(c.image)!} alt={c.name} className="size-10 rounded-full object-cover" />
                : <span title="Belum ada gambar" className="grid size-10 place-items-center rounded-full bg-cream-deep"><img src={PLACEHOLDER_IMG} alt="" className="size-5 opacity-40 grayscale" /></span>}</Td>}
              <Td className="font-semibold">{c.name}</Td><Td className="text-muted">{c.id}</Td><Td className="tabular-nums">{db.products.filter((p) => p[field(kind)] === c.id).length}</Td>
              <Td><Badge tone={c.status === 'aktif' ? 'sage' : 'muted'}>{c.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge></Td>
              <Td><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => { setForm({ kind, id: c.id, name: c.name, isNew: false, blurb: c.blurb ?? '', image: img(c.image) }); setErr(null) }}>Ubah</Button>
                {c.status === 'aktif' ? <Button size="sm" variant="ghost" className="text-danger" onClick={() => { setOff({ kind, id: c.id }); setMoveTo('') }}>Nonaktifkan</Button> : <Button size="sm" variant="ghost" onClick={() => toggle(kind, c.id, 'aktif')}>Aktifkan</Button>}</div></Td></tr>
          ))}
        </Table>
        {kind === 'animals' && <p className="p-4 text-xs text-muted">Kebijakan toko: jenis hewan anjing tidak tersedia.</p>}
      </Card>
    )
  }
  const offList = off ? (db[off.kind] as { id: string; name: string; status: string }[]) : []
  const offItem = offList.find((x) => x.id === off?.id)
  const related = off ? db.products.filter((p) => p[field(off.kind)] === off.id) : []
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2"><Section kind="categories" title="Kategori produk" /><Section kind="animals" title="Jenis hewan" /></div>
      <div className="grid gap-6 xl:grid-cols-2"><RequestsAdmin kind="kategori" /><RequestsAdmin kind="hewan" /></div>
      <Modal open={!!form} onClose={() => setForm(null)} title={`${form?.isNew ? 'Tambah' : 'Ubah'} ${form?.kind === 'animals' ? 'jenis hewan' : 'kategori'}`}>
        {form && <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await saveCategory(form.kind, form, form.isNew); if (r) setErr(r); else setForm(null) }}>
          <Field label="Nama"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Slug" hint={form.isNew ? 'Dibuat otomatis dari nama; harus unik.' : 'Slug tidak dapat diubah karena dipakai relasi produk.'}><Input value={form.isNew ? slugify(form.id || form.name) : form.id} disabled={!form.isNew} onChange={(e) => setForm({ ...form, id: e.target.value })} /></Field>
          {form.kind === 'animals' && <>
            <Field label="Keterangan singkat" hint="Tampil di bawah nama hewan di Beranda, mis. “Makanan, pasir, mainan”."><Input maxLength={80} value={form.blurb ?? ''} onChange={(e) => setForm({ ...form, blurb: e.target.value })} /></Field>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">Gambar jenis hewan</p>
              <ImageUploader value={form.image ? [form.image] : []} onChange={(v) => setForm({ ...form, image: v[0] ?? null })} max={1} primary={false} label="Unggah gambar hewan" />
              <p className="mt-1.5 text-xs text-muted">Tampil berbentuk lingkaran di Beranda. Gunakan foto persegi dengan hewan di tengah. Hapus gambar untuk memakai placeholder.</p>
            </div>
          </>}
          <Err e={err} /><Button className="w-full">Simpan</Button>
        </form>}
      </Modal>
      <Modal wide open={!!off} onClose={() => setOff(null)} title={`Nonaktifkan “${offItem?.name ?? ''}”?`}>
        {off && <div className="space-y-4">
          <p className="text-sm text-muted">Data tidak dihapus permanen. {related.length ? `${related.length} produk terkait:` : 'Tidak ada produk terkait.'}</p>
          {!!related.length && <ul className="max-h-40 overflow-y-auto rounded-xl border border-line bg-white text-sm">{related.map((p) => <li key={p.id} className="border-b border-line px-3 py-2 last:border-0">{p.name} <span className="text-xs text-muted">{p.sku}</span></li>)}</ul>}
          {!!related.length && <Field label="Pindahkan produk terkait ke (opsional)" hint="Jika tidak dipindah, produk tetap tampil namun filter kategori/hewan ini disembunyikan."><Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}><option value="">Jangan pindahkan</option>{offList.filter((x) => x.id !== off.id && x.status === 'aktif').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOff(null)}>Batal</Button><Button variant="danger" onClick={async () => { await toggle(off.kind, off.id, 'nonaktif', moveTo || undefined); setOff(null) }}>Nonaktifkan</Button></div>
        </div>}
      </Modal>
    </div>
  )
}

export default CategoriesMgr
