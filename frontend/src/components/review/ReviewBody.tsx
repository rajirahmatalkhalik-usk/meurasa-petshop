import { tgl } from '@/lib/format'
import { type AspectKey, type Review } from '@/types'

const ASPECT_LABEL = (colored?: boolean): Record<AspectKey, string> => ({ kualitas: colored ? 'Kualitas & warna' : 'Kualitas produk', kondisi: 'Kondisi saat diterima', sesuai: 'Sesuai deskripsi', kemasan: 'Kualitas kemasan' })

export function ReviewBody({ r, colored }: { r: Review; colored?: boolean }) {
  const labels = ASPECT_LABEL(colored)
  const asp = Object.entries(r.aspects ?? {}) as [AspectKey, number | null][]
  return (
    <>
      {asp.length > 0 && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{asp.map(([k, v]) => <span key={k}>{labels[k]}: <b className="text-ink">{v ? `${v}/5` : 'Tidak relevan'}</b></span>)}</div>}
      <p className="mt-3 text-sm leading-relaxed text-ink/80">{r.text}</p>
      {!!r.images?.length && <div className="mt-3 flex gap-2">{r.images.map((src, i) => <img key={i} src={src} alt={`Foto ulasan ${i + 1}`} className="size-20 rounded-lg object-cover" />)}</div>}
      {r.replies?.map((rp_, i) => (
        <div key={i} className="mt-3 rounded-xl border-l-4 border-sage bg-sage-soft/50 px-4 py-3 text-sm">
          <p className="text-xs font-bold text-sage-deep">Balasan {rp_.by === 'penjual' ? 'penjual' : 'admin'} · {rp_.name} <span className="font-normal text-muted">· {tgl(rp_.at)}</span></p>
          <p className="mt-1 text-ink/80">{rp_.text}</p>
        </div>
      ))}
    </>
  )
}

export default ReviewBody
