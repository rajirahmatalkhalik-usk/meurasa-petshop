/**
 * Kelola ulasan (mode penjual: balas; mode admin: moderasi).
 */

import { useState } from 'react'
import { Send } from 'lucide-react'
import { ProductImage } from '@/components/product/ProductImage'
import { ReviewBody } from '@/components/review/ReviewBody'
import { ReviewStatusBadge } from '@/components/review/ReviewStatusBadge'
import { Button, Card, Empty, Field, Input, Modal, Select, Stars, Table, Td, Textarea } from '@/components/ui'
import { REVIEW_STATUS_LABEL } from '@/constants'
import { tgl } from '@/lib/format'
import { hasPersonalInfo } from '@/lib/text'
import { Err, SearchBox } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'
import { type ReviewStatus } from '@/types'

export function ReviewsPanel({ mode }: { mode: 'penjual' | 'admin' }) {
  const { db, user, product, replyReview, moderateReview } = useStore()
  const [star, setStar] = useState('semua')
  const [status, setStatus] = useState('semua')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [reply, setReply] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const shopProducts = new Set(db.products.filter((p) => mode === 'admin' || p.shopId === user?.shopId).map((p) => p.id))
  const uname = (id: number) => { const n = db.reviews.find((r) => r.userId === id)?.userName ?? db.users.find((u) => u.id === id)?.name ?? 'Pengguna'; return mode === 'admin' ? n : n.split(' ')[0] + ' ' + (n.split(' ')[1]?.[0] ?? '') + '.' }
  const list = db.reviews.filter((r) => shopProducts.has(r.productId)
    && (mode === 'admin' || r.status === 'tampil' || r.status === 'ditinjau')
    && (star === 'semua' || r.rating === +star) && (status === 'semua' || r.status === status)
    && (product(r.productId)?.name + ' ' + uname(r.userId)).toLowerCase().includes(q.toLowerCase()))
  const r = db.reviews.find((x) => x.id === open && shopProducts.has(x.productId))
  const sendReply = () => {
    setErr('')
    if (reply.trim().length < 5) return setErr('Balasan minimal 5 karakter.')
    if (reply.length > 500) return setErr('Balasan maksimal 500 karakter.')
    if (hasPersonalInfo(reply)) return setErr('Jangan cantumkan nomor telepon atau email di balasan publik. Arahkan pembeli ke Tautan Bantuan.')
    replyReview(r!.id, mode, reply.trim()); setReply('')
  }
  const moderate = (s: ReviewStatus) => {
    setErr('')
    if (s === 'disembunyikan' && note.trim().length < 5) return setErr('Tuliskan alasan penyembunyian/penolakan (min. 5 karakter).')
    moderateReview(r!.id, s, note.trim() || undefined); setNote('')
  }
  return (
    <Card>
      <div className="flex flex-wrap gap-3 border-b border-line p-4">
        <SearchBox value={q} onChange={setQ} placeholder={mode === 'admin' ? 'Cari produk atau pengguna' : 'Cari produk'} />
        <Select className="h-10 w-40" value={star} onChange={(e) => setStar(e.target.value)} aria-label="Filter rating"><option value="semua">Semua rating</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} bintang</option>)}</Select>
        <Select className="h-10 w-52" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status"><option value="semua">Semua status</option>{(Object.keys(REVIEW_STATUS_LABEL) as ReviewStatus[]).filter((s) => mode === 'admin' || s === 'tampil' || s === 'ditinjau').map((s) => <option key={s} value={s}>{REVIEW_STATUS_LABEL[s]}</option>)}</Select>
        <span className="ml-auto self-center text-sm text-muted">{list.length} ulasan</span>
      </div>
      {mode === 'penjual' && <p className="border-b border-line bg-cream/60 px-4 py-2 text-xs text-muted">Menampilkan ulasan produk toko Anda yang sudah lolos moderasi. Penjual dapat membalas, tetapi tidak dapat mengubah rating atau komentar pembeli.</p>}
      {!list.length ? <div className="p-6"><Empty title="Tidak ada ulasan" text="Tidak ada ulasan yang cocok dengan filter." /></div> : (
        <Table head={['Produk', 'Pengulas', 'Rating', 'Ulasan', 'Tanggal', 'Status', '']}>
          {list.map((x) => (
            <tr key={x.id} className="hover:bg-cream/60"><Td className="max-w-48 font-semibold"><span className="line-clamp-2">{product(x.productId)?.name}</span></Td><Td className="text-muted">{uname(x.userId)}</Td><Td><Stars value={x.rating} size={12} /></Td>
              <Td className="max-w-72 text-muted"><span className="line-clamp-2">{x.text}</span>{!!x.replies?.length && <span className="text-xs text-sage">{x.replies.length} balasan</span>}</Td><Td className="whitespace-nowrap text-muted">{tgl(x.date)}</Td>
              <Td><ReviewStatusBadge s={x.status} /></Td><Td><Button size="sm" variant="outline" onClick={() => { setOpen(x.id); setErr(''); setReply(''); setNote('') }}>Detail</Button></Td></tr>
          ))}
        </Table>
      )}
      <Modal wide open={!!r} onClose={() => setOpen(null)} title="Detail ulasan">
        {r && <div className="space-y-4">
          <div className="flex items-center gap-3">{product(r.productId) && <ProductImage p={product(r.productId)!} className="size-12 rounded-lg" />}<div><p className="font-semibold">{product(r.productId)?.name}</p><p className="flex flex-wrap items-center gap-2 text-xs text-muted">{uname(r.userId)} · {tgl(r.date)}{r.orderId && ` · ${r.orderId}`} <ReviewStatusBadge s={r.status} /></p></div><span className="ml-auto"><Stars value={r.rating} size={16} /></span></div>
          {r.modNote && <p className="rounded-xl bg-cream-deep px-3 py-2 text-xs">Catatan moderasi: {r.modNote}</p>}
          <ReviewBody r={r} colored={product(r.productId)?.colorVariants} />
          {mode === 'admin' && <div className="rounded-xl border border-line bg-white p-4">
            <p className="text-sm font-bold">Moderasi</p>
            <Input className="mt-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Alasan / catatan (wajib untuk menyembunyikan)" />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={r.status === 'tampil'} onClick={() => moderate('tampil')}>Publikasikan</Button>
              <Button size="sm" variant="outline" disabled={r.status === 'ditinjau'} onClick={() => moderate('ditinjau')}>Tandai untuk ditinjau</Button>
              <Button size="sm" variant="danger" disabled={r.status === 'disembunyikan'} onClick={() => moderate('disembunyikan')}>Sembunyikan / tolak</Button>
            </div>
            <p className="mt-2 text-xs text-muted">Kebijakan: ulasan tidak disembunyikan hanya karena rating rendah; hanya untuk spam, SARA, data pribadi, atau konten tidak relevan. Rating pembeli tidak dapat diubah.</p>
          </div>}
          {(mode === 'admin' || r.status === 'tampil') && <div>
            <Field label={`Balas sebagai ${mode === 'penjual' ? 'penjual' : 'admin'}`} hint="Gunakan bahasa sopan dan profesional; jangan cantumkan data pribadi."><Textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={500} /></Field>
            <Button className="mt-2" size="sm" onClick={sendReply}><Send className="size-3.5" />Kirim Balasan</Button>
          </div>}
          <Err e={err} />
        </div>}
      </Modal>
    </Card>
  )
}

export default ReviewsPanel
