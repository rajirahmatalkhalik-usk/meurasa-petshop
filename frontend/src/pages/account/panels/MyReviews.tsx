import { useState } from 'react'
import { ProductImage } from '@/components/product/ProductImage'
import { ReviewBody } from '@/components/review/ReviewBody'
import { ReviewStatusBadge } from '@/components/review/ReviewStatusBadge'
import { Button, Card, Empty, Modal, Stars } from '@/components/ui'
import { tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type Review } from '@/types'

export function MyReviews() {
  const { db, user, product } = useStore()
  const [open, setOpen] = useState<Review | null>(null)
  const list = db.reviews.filter((r) => r.userId === user!.id)
  return (
    <Card className="p-6"><p className="mb-1 font-bold">Ulasan saya</p><p className="mb-4 text-xs text-muted">Ulasan baru menunggu moderasi admin sebelum tampil di halaman produk dan dihitung pada rating.</p>
      {!list.length ? <Empty title="Belum ada ulasan" text="Ulas produk dari pesanan yang sudah selesai." action={<Button onClick={() => go('/pesanan')}>Riwayat pesanan</Button>} /> : (
        <div className="divide-y divide-line">
          {list.map((r) => { const p = product(r.productId); return (
            <div key={r.id} className="flex flex-wrap items-center gap-4 py-4">
              {p && <ProductImage p={p} className="size-14 rounded-xl" />}
              <div className="min-w-0 flex-1"><p className="font-semibold">{p?.name ?? 'Produk dihapus'}</p><p className="flex items-center gap-2 text-xs text-muted"><Stars value={r.rating} size={12} />{tgl(r.date)}{r.images?.length ? ` · ${r.images.length} foto` : ''}</p><p className="mt-1 line-clamp-1 text-sm text-ink/75">{r.text}</p></div>
              <ReviewStatusBadge s={r.status} /><Button size="sm" variant="outline" onClick={() => setOpen(r)}>Lihat detail</Button>
            </div>
          ) })}
        </div>
      )}
      <Modal wide open={!!open} onClose={() => setOpen(null)} title="Detail ulasan">
        {open && <><p className="font-semibold">{product(open.productId)?.name}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted"><Stars value={open.rating} />{tgl(open.date)}{open.orderId && ` · ${open.orderId}`}<ReviewStatusBadge s={open.status} /></p>
          {open.modNote && <p className="mt-3 rounded-xl bg-cream-deep px-3 py-2 text-xs">Catatan moderasi: {open.modNote}</p>}
          <ReviewBody r={open} colored={product(open.productId)?.colorVariants} />
          {open.status === 'tampil' && <Button size="sm" variant="ghost" className="mt-4" onClick={() => go(`/produk/${open.productId}`)}>Lihat di halaman produk →</Button>}</>}
      </Modal>
    </Card>
  )
}

export default MyReviews
