/**
 * Unggah gambar produk (diperkecil lalu dikirim sebagai data URL).
 */

import { useState } from 'react'
import { AlertCircle, Crown, ImagePlus, Loader2, RefreshCw, X } from 'lucide-react'
import { cx } from '@/lib/cx'
import { fileToThumb, imageError, img, PLACEHOLDER_IMG } from '@/lib/image'

/**
 * Unggah gambar multi-file dengan pratinjau. value[0] adalah gambar utama.
 * Gambar diperkecil di peramban lalu dikirim sebagai data URL bersama formulir pemiliknya (disimpan di MongoDB).
 */
export function ImageUploader({ value, onChange, max = 5, label = 'Unggah Gambar Produk', primary = true }: { value: string[]; onChange: (v: string[]) => void; max?: number; label?: string; primary?: boolean }) {
  const [errs, setErrs] = useState<string[]>([])
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const add = async (files: File[], replaceAt?: number) => {
    const e: string[] = []
    let ok = files.filter((f) => { const r = imageError(f); if (r) e.push(r); return !r })
    const room = replaceAt !== undefined ? 1 : max - value.length
    if (ok.length > room) { e.push(room <= 0 ? `Sudah mencapai batas ${max} gambar.` : `Hanya ${room} gambar lagi yang dapat ditambahkan; ${ok.length - room} file diabaikan.`); ok = ok.slice(0, Math.max(0, room)) }
    setBusy(true)
    try {
      const thumbs = await Promise.all(ok.map((f) => fileToThumb(f, 900)))
      if (replaceAt !== undefined && thumbs[0]) onChange(value.map((v, i) => (i === replaceAt ? thumbs[0] : v)))
      else if (thumbs.length) onChange([...value, ...thumbs])
    } catch { e.push('Gagal membaca salah satu file gambar.') }
    setBusy(false); setErrs(e)
  }
  const accept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
  return (
    <div>
      <div onDragOver={(ev) => { ev.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(ev) => { ev.preventDefault(); setDrag(false); add(Array.from(ev.dataTransfer.files)) }}
        className={cx('flex flex-col items-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition', drag ? 'border-sage bg-sage-soft/50' : 'border-line bg-white')}>
        <span className="grid size-11 place-items-center rounded-full bg-sage-soft text-sage">{busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}</span>
        <p className="mt-2 text-sm font-bold">{label}</p>
        <p className="text-xs text-muted">Seret & lepas di sini, atau pilih file · JPG, JPEG, PNG, WebP · maks. 5 MB per gambar</p>
        <label className={cx('mt-3 inline-flex h-8 cursor-pointer items-center rounded-full bg-sage px-4 text-[13px] font-semibold text-cream hover:bg-sage-deep', value.length >= max && 'pointer-events-none opacity-50')}>
          Pilih file<input type="file" multiple={max > 1} accept={accept} className="hidden" disabled={value.length >= max} onChange={(ev) => { add(Array.from(ev.target.files ?? [])); ev.target.value = '' }} />
        </label>
        <p className="mt-2 text-xs font-semibold tabular-nums text-ink">{value.length} dari {max} gambar</p>
      </div>
      {!!errs.length && <ul className="mt-2 space-y-1">{errs.map((e, i) => <li key={i} className="flex items-start gap-1 text-xs text-danger"><AlertCircle className="mt-0.5 size-3 shrink-0" />{e}</li>)}</ul>}
      {!!value.length && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {value.map((src, i) => (
            <div key={i + src.slice(-24)} className={cx('group relative aspect-square overflow-hidden rounded-xl border-2 bg-cream-deep', primary && i === 0 ? 'border-orange' : 'border-transparent')}>
              <img src={img(src) ?? PLACEHOLDER_IMG} alt={`Gambar ${i + 1}`} className="h-full w-full object-cover" />
              {primary && i === 0 && <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full bg-orange px-1.5 py-0.5 text-[10px] font-bold text-ink"><Crown className="size-2.5" />Utama</span>}
              <div className="absolute inset-x-1 bottom-1 flex justify-center gap-1">
                {primary && i > 0 && <button type="button" onClick={() => onChange([src, ...value.filter((_, j) => j !== i)])} className="rounded-full bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-sage shadow" title="Jadikan gambar utama">Utama</button>}
                <label className="grid size-6 cursor-pointer place-items-center rounded-full bg-white/95 text-ink shadow" title="Ganti gambar"><RefreshCw className="size-3" /><input type="file" accept={accept} className="hidden" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) add([f], i); ev.target.value = '' }} /></label>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid size-6 place-items-center rounded-full bg-white/95 text-danger shadow" title="Hapus gambar" aria-label={`Hapus gambar ${i + 1}`}><X className="size-3" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {primary && value.length > 1 && <p className="mt-1.5 text-xs text-muted">Gambar pertama (bertanda Utama) tampil di katalog. Klik "Utama" pada gambar lain untuk menggantinya.</p>}
    </div>
  )
}

export default ImageUploader
