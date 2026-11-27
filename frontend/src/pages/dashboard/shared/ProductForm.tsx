import { useState } from 'react'
import { ImageUploader } from '@/components/product/ImageUploader'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { productImages } from '@/lib/image'
import { useStore } from '@/store'
import { type AnimalId, type CategoryId, type Product } from '@/types'

export function ProductForm({ edit, onClose }: { edit?: Product; onClose: () => void }) {
  const { saveProduct, activeCats, activeAnimals, user } = useStore()
  const [f, setF] = useState<Product>(edit ?? { id: 0, name: '', brand: '', animal: 'kucing', category: 'makanan', price: 0, stock: 0, sold: 0, weight: '', image: '', images: [], description: '', status: 'aktif', sku: `MRS-NEW-${Date.now().toString().slice(-3)}`,
    ship: { grams: 500, l: 20, w: 15, h: 10, simulated: true }, createdAt: new Date().toISOString(), shopId: user?.shopId ?? 1 })
  const [imgs, setImgs] = useState<string[]>(edit ? productImages(edit) : [])
  const setShip = (k: keyof Product['ship'], v: number) => setF((x) => ({ ...x, ship: { ...x.ship, [k]: v } }))
  const [err, setErr] = useState<Record<string, string>>({})
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF((x) => ({ ...x, [k]: v }))
  const [saving, setSaving] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.length < 4) er.name = 'Nama minimal 4 karakter'
    if (f.price < 1000) er.price = 'Harga minimal Rp1.000'
    if (f.stock < 0) er.stock = 'Stok tidak boleh negatif'
    if (!f.weight.trim() && !f.size?.trim()) er.weight = 'Isi berat/isi atau ukuran'
    if (f.ship.grams < 1 || f.ship.grams > 50000 || [f.ship.l, f.ship.w, f.ship.h].some((n) => n < 1 || n > 200)) er.ship = 'Berat 1–50.000 g dan dimensi 1–200 cm'
    setErr(er); if (Object.keys(er).length) return
    // Gambar utama = elemen pertama; disimpan pada record produk yang sama (ID produk tetap).
    setSaving(true)
    const r = await saveProduct({ ...f, images: imgs, image: imgs[0] ?? '' })
    setSaving(false)
    if (r) return setErr({ form: r })
    onClose()
  }
  return (
    <form className="grid gap-4 md:grid-cols-2" onSubmit={submit}>
      <div className="md:col-span-2"><Field label="Nama produk" error={err.name}><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field></div>
      <Field label="Merek"><Input value={f.brand} onChange={(e) => set('brand', e.target.value)} /></Field>
      <Field label="SKU"><Input value={f.sku} onChange={(e) => set('sku', e.target.value)} /></Field>
      <Field label="Jenis hewan"><Select value={f.animal} onChange={(e) => set('animal', e.target.value as AnimalId)}>{activeAnimals.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
      <Field label="Kategori" hint="Butuh kategori baru? Ajukan ke admin dari menu Ajukan kategori."><Select value={f.category} onChange={(e) => set('category', e.target.value as CategoryId)}>{activeCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
      <Field label="Harga (Rp)" error={err.price}><Input type="number" value={f.price || ''} onChange={(e) => set('price', +e.target.value)} /></Field>
      <Field label="Harga coret (opsional)"><Input type="number" value={f.compareAt ?? ''} onChange={(e) => set('compareAt', e.target.value ? +e.target.value : undefined)} /></Field>
      <Field label="Stok" error={err.stock}><Input type="number" value={f.stock} onChange={(e) => set('stock', +e.target.value)} /></Field>
      <Field label="Berat/isi (tampil ke pembeli)" error={err.weight}><Input value={f.weight} onChange={(e) => set('weight', e.target.value)} placeholder="500 g · 1 kg · 100 ml · isi 30" /></Field>
      <div className="md:col-span-2"><Field label="Ukuran barang (opsional, tampil ke pembeli)"><Input value={f.size ?? ''} onChange={(e) => set('size', e.target.value || undefined)} placeholder="mis. 45 × 35 × 55 cm untuk kandang" /></Field></div>
      <div className="rounded-xl border border-dashed border-line p-3 md:col-span-2">
        <p className="text-[13px] font-semibold">Data pengiriman (untuk estimasi ongkir, tidak tampil sebagai atribut utama)</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Field label="Berat kirim (g)"><Input type="number" value={f.ship.grams} onChange={(e) => setShip('grams', +e.target.value)} /></Field>
          <Field label="P (cm)"><Input type="number" value={f.ship.l} onChange={(e) => setShip('l', +e.target.value)} /></Field>
          <Field label="L (cm)"><Input type="number" value={f.ship.w} onChange={(e) => setShip('w', +e.target.value)} /></Field>
          <Field label="T (cm)"><Input type="number" value={f.ship.h} onChange={(e) => setShip('h', +e.target.value)} /></Field>
        </div>
        {err.ship && <p className="mt-1 text-xs text-danger">{err.ship}</p>}
        <label className="mt-2 flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-sage" checked={f.ship.simulated} onChange={(e) => setF({ ...f, ship: { ...f.ship, simulated: e.target.checked } })} />Tandai sebagai data simulasi (belum ditimbang/diukur)</label>
      </div>
      <div className="md:col-span-2">
        <p className="mb-1.5 text-[13px] font-semibold">Gambar produk</p>
        <ImageUploader value={imgs} onChange={setImgs} />
        <p className="mt-1.5 text-xs text-muted">Gambar diperkecil lalu disimpan bersama data produk di server. Tanpa gambar, produk memakai placeholder.</p>
      </div>
      <div className="md:col-span-2"><Field label="Deskripsi"><Textarea value={f.description} onChange={(e) => set('description', e.target.value)} /></Field></div>
      <Field label="Status"><Select value={f.status} onChange={(e) => set('status', e.target.value as Product['status'])}><option value="aktif">Aktif (tampil)</option><option value="draf">Draf</option></Select></Field>
      <div className="flex items-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Batal</Button><Button className="flex-1" loading={saving}>Simpan produk</Button></div>
      {err.form && <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-sm text-danger md:col-span-2">{err.form}</p>}
    </form>
  )
}

export default ProductForm
