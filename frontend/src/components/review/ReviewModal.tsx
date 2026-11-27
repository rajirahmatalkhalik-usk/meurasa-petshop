/**
 * Formulir menulis ulasan untuk pesanan yang selesai.
 */

import { useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { ReviewStatusBadge } from './ReviewStatusBadge'
import { ProductImage } from '@/components/product/ProductImage'
import { Badge, Button, Field, Modal, Stars, Textarea } from '@/components/ui'
import { rp } from '@/lib/format'
import { fileToThumb } from '@/lib/image'
import { useStore } from '@/store'
import { type AspectKey } from '@/types'

const ASPECTS: [AspectKey, string][] = [['kualitas', 'Kualitas produk'], ['kondisi', 'Kondisi saat diterima'], ['sesuai', 'Kesesuaian dengan deskripsi'], ['kemasan', 'Kualitas kemasan']]

export function ReviewModal({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { db, user, product, addReview, toast } = useStore()
  const o = db.orders.find((x) => x.id === orderId && x.userId === user?.id)
  const [pid, setPid] = useState<number | null>(null)
  const [f, setF] = useState<{ rating: number; aspects: Record<AspectKey, number | null>; text: string; images: string[] }>({ rating: 0, aspects: { kualitas: 0, kondisi: 0, sesuai: 0, kemasan: 0 }, text: '', images: [] })
  const [err, setErr] = useState('')
  if (!o) return null
  if (o.status !== 'selesai') return <Modal open onClose={onClose} title="Ulas produk"><p className="text-sm text-muted">Ulasan hanya dapat ditulis untuk pesanan berstatus Selesai.</p></Modal>
  const p = pid ? product(pid) : undefined
  const existing = (id: number) => db.reviews.find((r) => r.orderId === o.id && r.productId === id && r.userId === user!.id)
  const addFiles = async (files: FileList | null) => {
    if (!files) return
    const arr = Array.from(files)
    if (f.images.length + arr.length > 3) return toast('Maksimal 3 foto per ulasan.', 'err')
    for (const file of arr) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast(`${file.name}: hanya JPG, PNG, atau WEBP.`, 'err')
      if (file.size > 5e6) return toast(`${file.name}: maksimal 5 MB.`, 'err')
    }
    const thumbs = await Promise.all(arr.map((x) => fileToThumb(x)))
    setF((s) => ({ ...s, images: [...s.images, ...thumbs] }))
  }
  const submit = async () => {
    setErr('')
    if (!f.rating) return setErr('Rating keseluruhan wajib diisi.')
    if (Object.values(f.aspects).some((v) => v === 0)) return setErr('Nilai setiap aspek atau pilih "Tidak relevan".')
    if (f.text.trim().length < 10) return setErr('Komentar minimal 10 karakter.')
    if (f.text.length > 500) return setErr('Komentar maksimal 500 karakter.')
    const r = await addReview({ productId: pid!, orderId: o.id, rating: f.rating, text: f.text.trim(), aspects: f.aspects, images: f.images })
    if (r) return setErr(r)
    setPid(null); setF({ rating: 0, aspects: { kualitas: 0, kondisi: 0, sesuai: 0, kemasan: 0 }, text: '', images: [] })
  }
  return (
    <Modal wide open onClose={onClose} title={p ? `Ulas: ${p.name}` : `Ulas produk · ${o.id}`}>
      {!p ? (
        <div className="divide-y divide-line">
          {o.items.map((it) => { const x = product(it.productId); const ex = existing(it.productId); return x && (
            <div key={it.productId} className="flex flex-wrap items-center gap-3 py-3">
              <ProductImage p={x} className="size-12 rounded-lg" /><span className="min-w-0 flex-1 text-sm font-semibold">{x.name}<span className="block text-xs font-normal text-muted">× {it.qty}</span></span>
              {ex ? <ReviewStatusBadge s={ex.status} /> : <Badge tone="muted">Belum diulas</Badge>}
              {ex ? <span className="text-xs text-muted">Sudah diulas</span> : <Button size="sm" onClick={() => setPid(it.productId)}>Tulis ulasan</Button>}
            </div>
          ) })}
        </div>
      ) : (
        <div className="space-y-5">
          <div><p className="mb-1.5 text-[13px] font-semibold">Rating keseluruhan *</p><Stars value={f.rating} size={28} onChange={(n) => setF({ ...f, rating: n })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {ASPECTS.map(([k, l]) => (
              <div key={k} className="rounded-xl border border-line bg-white p-3">
                <p className="text-[13px] font-semibold">{k === 'kualitas' && p.colorVariants ? 'Kualitas & warna produk' : l}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {f.aspects[k] === null ? <span className="text-xs text-muted">Tidak relevan</span> : <Stars value={f.aspects[k] ?? 0} size={18} onChange={(n) => setF({ ...f, aspects: { ...f.aspects, [k]: n } })} />}
                  <button type="button" className="text-xs font-semibold text-sage" onClick={() => setF({ ...f, aspects: { ...f.aspects, [k]: f.aspects[k] === null ? 0 : null } })}>{f.aspects[k] === null ? 'Beri nilai' : 'Tidak relevan'}</button>
                </div>
              </div>
            ))}
          </div>
          <Field label="Komentar / pengalaman *" hint={`${f.text.length}/500 karakter · min. 10`}><Textarea maxLength={500} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="Bagaimana produk ini untuk hewan Anda?" /></Field>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold">Foto produk (opsional, maks. 3)</p>
            <div className="flex flex-wrap gap-2">
              {f.images.map((src, i) => <div key={i} className="relative"><img src={src} alt="" className="size-20 rounded-lg object-cover" /><button type="button" aria-label="Hapus foto" onClick={() => setF({ ...f, images: f.images.filter((_, j) => j !== i) })} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-cream"><X className="size-3" /></button></div>)}
              {f.images.length < 3 && <label className="grid size-20 cursor-pointer place-items-center rounded-lg border border-dashed border-line bg-white text-muted hover:border-sage"><ImagePlus className="size-5" /><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} /></label>}
            </div>
            <p className="mt-1 text-xs text-muted">JPG/PNG/WEBP, maks. 5 MB. Gambar diperkecil lalu disimpan bersama ulasan di server.</p>
          </div>
          {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
          <div className="flex justify-between gap-2"><Button variant="outline" onClick={() => setPid(null)}>Kembali</Button><Button onClick={submit}>Kirim Ulasan</Button></div>
          <p className="text-xs text-muted">Ulasan akan ditinjau admin sebelum dipublikasikan. Harga pesanan: {rp(o.items.find((i) => i.productId === pid)!.price)}.</p>
        </div>
      )}
    </Modal>
  )
}

export default ReviewModal
