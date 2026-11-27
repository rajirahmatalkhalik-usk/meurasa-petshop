import { Heart, Star } from 'lucide-react'
import { ProductImage } from './ProductImage'
import { Badge, Button } from '@/components/ui'
import { cx } from '@/lib/cx'
import { rp } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type Product } from '@/types'

export function ProductCard({ p }: { p: Product }) {
  const { db, toggleWish, addToCart, rating } = useStore()
  const r = rating(p.id)
  const wished = db.wishlist.includes(p.id)
  const off = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0
  return (
    <div className="group flex flex-col">
      <div className="relative">
        <button onClick={() => go(`/produk/${p.id}`)} className="block w-full overflow-hidden rounded-2xl">
          <ProductImage p={p} className="aspect-[4/5] rounded-2xl transition duration-500 group-hover:scale-[1.03]" />
        </button>
        <div className="absolute left-3 top-3 flex gap-1.5">
          {off > 0 && <Badge tone="orange">−{off}%</Badge>}
          {p.stock === 0 ? <Badge tone="ink">Stok habis</Badge> : p.stock <= 5 && <Badge tone="muted">Sisa {p.stock}</Badge>}
        </div>
        <button onClick={() => toggleWish(p.id)} aria-label="Wishlist"
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-cream/90 backdrop-blur transition hover:scale-110">
          <Heart className={cx('size-4', wished ? 'fill-orange text-orange' : 'text-ink')} />
        </button>
        <button onClick={() => addToCart(p.id)} disabled={p.stock === 0}
          className="absolute inset-x-3 bottom-3 h-10 translate-y-2 rounded-full bg-sage text-sm font-semibold text-cream opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 disabled:hidden max-md:hidden">
          + Keranjang
        </button>
      </div>
      <button onClick={() => go(`/produk/${p.id}`)} className="mt-3 text-left">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{p.brand}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink group-hover:text-sage">{p.name}</h3>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-bold tabular-nums">{rp(p.price)}</span>
          {p.compareAt && <span className="text-xs text-muted line-through tabular-nums">{rp(p.compareAt)}</span>}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          {r.count ? <><Star className="size-3 fill-orange text-orange" />{r.avg.toFixed(1)} ({r.count})</> : 'Belum ada ulasan'} · {p.sold} terjual
        </div>
      </button>
      <Button size="sm" variant="outline" className="mt-3 md:hidden" disabled={p.stock === 0} onClick={() => addToCart(p.id)}>+ Keranjang</Button>
    </div>
  )
}

export default ProductCard
