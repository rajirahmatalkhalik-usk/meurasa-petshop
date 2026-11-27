/**
 * Wishlist — URL: #/wishlist
 */

import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductCard } from '@/components/product/ProductCard'
import { Button, Empty } from '@/components/ui'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Wishlist() {
  const { db, product } = useStore()
  const list = db.wishlist.map(product).filter(Boolean)
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], ['Wishlist']]} />
      <h1 className="mb-8 text-3xl font-extrabold">Wishlist <span className="text-muted">({list.length})</span></h1>
      {list.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{list.map((p) => <ProductCard key={p!.id} p={p!} />)}</div>
        : <Empty title="Wishlist masih kosong" text="Ketuk ikon hati pada produk untuk menyimpannya di sini." action={<Button onClick={() => go('/produk')}>Jelajahi produk</Button>} />}
    </Wrap>
  )
}

export default Wishlist
