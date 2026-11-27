/**
 * Katalog produk + filter — URL: #/produk
 */

import { useEffect, useState } from 'react'
import { AlertCircle, Check, Loader2, Search, SlidersHorizontal } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductCard } from '@/components/product/ProductCard'
import { Button, Empty, Input, Modal, Select } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import { cx } from '@/lib/cx'
import { rp } from '@/lib/format'
import { useStore } from '@/store'
import { type AnimalId, type CategoryId, type Product } from '@/types'

const PAGE_SIZE = 9

export function Catalog({ query }: { query: URLSearchParams }) {
  const { db, activeAnimals, activeCats } = useStore()
  const [q, setQ] = useState(query.get('q') ?? '')
  const [animals, setAnimals] = useState<AnimalId[]>(query.get('hewan') ? [query.get('hewan') as AnimalId] : [])
  const [cats, setCats] = useState<CategoryId[]>(query.get('kategori') ? [query.get('kategori') as CategoryId] : [])
  const [max, setMax] = useState(500000)
  const [ratings, setRatings] = useState<number[]>([])
  const [inStock, setInStock] = useState(false)
  const [promo, setPromo] = useState(query.get('promo') === '1')
  const [sort, setSort] = useState(query.get('urut') ?? 'relevan')
  const [showFilter, setShowFilter] = useState(false)

  // Pencarian, filter, urutan, dan paginasi dilakukan server (GET /products); input teks di-debounce.
  const [dq, setDq] = useState(q)
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t) }, [q])
  const sig = JSON.stringify([dq, animals, cats, max, ratings, inStock, promo, sort])
  const [list, setList] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [pageNo, setPageNo] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)
  const [wanted, setWanted] = useState({ sig, n: 1 })
  const target = wanted.sig === sig ? wanted.n : 1

  useEffect(() => {
    const ctl = new AbortController()
    const append = target > 1
    if (append) setMore(true); else setLoading(true)
    api.page<Product>('/products', { q: dq, animal: animals, category: cats, max_price: max, rating: ratings, in_stock: inStock, promo, sort, page: target, per_page: PAGE_SIZE }, ctl.signal)
      .then(({ items, meta }) => {
        setList((l) => (append ? [...l, ...items.filter((i) => !l.some((x) => x.id === i.id))] : items))
        setTotal(meta.total); setPageNo(meta.page); setLastPage(meta.last_page); setError(null)
      })
      .catch((e) => { if (!ctl.signal.aborted) setError(errorMessage(e)) })
      .finally(() => { if (!ctl.signal.aborted) { setLoading(false); setMore(false) } })
    return () => ctl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, target, nonce])
  const visible = list

  const toggle = <T,>(arr: T[], v: T, set: (a: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const reset = () => { setQ(''); setAnimals([]); setCats([]); setMax(500000); setRatings([]); setInStock(false); setPromo(false) }
  const active = !!(q || animals.length || cats.length || max < 500000 || ratings.length || inStock || promo)
  const title = animals.length === 1 ? `Kebutuhan ${db.animals.find((a) => a.id === animals[0])?.name ?? ''}` : cats.length === 1 ? db.categories.find((c) => c.id === cats[0])?.name ?? 'Produk' : 'Semua Produk'

  const Check_ = ({ on, label, onClick, count, radio }: { on: boolean; label: React.ReactNode; onClick: () => void; count?: number; radio?: boolean }) => (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 py-1.5 text-left text-sm hover:text-sage">
      <span className={cx('grid size-4.5 place-items-center border transition', radio ? 'rounded-full' : 'rounded-md', on ? 'border-sage bg-sage text-cream' : 'border-line bg-white')}>{on && (radio ? <span className="size-1.5 rounded-full bg-cream" /> : <Check className="size-3" />)}</span>
      <span className="flex flex-1 items-center gap-1.5">{label}</span>{count !== undefined && <span className="text-xs text-muted tabular-nums">{count}</span>}
    </button>
  )
  const filters = (
    <div className="space-y-7">
      <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Jenis hewan</p>
        {activeAnimals.map((a) => <Check_ key={a.id} on={animals.includes(a.id)} label={a.name} count={db.products.filter((p) => p.animal === a.id && p.status === 'aktif').length} onClick={() => toggle(animals, a.id, setAnimals)} />)}</div>
      <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Kategori</p>
        {activeCats.map((c) => <Check_ key={c.id} on={cats.includes(c.id)} label={c.name} onClick={() => toggle(cats, c.id, setCats)} />)}</div>
      <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Harga maksimal</p>
        <input type="range" min={10000} max={500000} step={5000} value={max} onChange={(e) => setMax(+e.target.value)} className="w-full accent-sage" />
        <p className="text-sm font-semibold tabular-nums">{rp(max)}</p></div>
      <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Rating</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((n) => { const on = ratings.includes(n); return (
            <button key={n} type="button" role="checkbox" aria-checked={on} aria-label={`${n} bintang`} onClick={() => toggle(ratings, n, setRatings)}
              className={cx('flex h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold transition', on ? 'border-sage bg-sage-soft text-sage-deep' : 'border-line bg-white hover:border-sage/50')}>
              <span className={cx('grid size-4 shrink-0 place-items-center rounded border', on ? 'border-sage bg-sage text-cream' : 'border-line')}>{on && <Check className="size-3" />}</span>{n}⭐
            </button>) })}
        </div>
        {!!ratings.length && <button type="button" onClick={() => setRatings([])} className="mt-2 text-xs font-semibold text-sage hover:underline">Hapus pilihan rating</button>}
</div>
      <div><Check_ on={inStock} label="Hanya yang tersedia" onClick={() => setInStock(!inStock)} /><Check_ on={promo} label="Sedang promo" onClick={() => setPromo(!promo)} /></div>
      <Button variant="outline" size="sm" className="w-full" onClick={reset}>Atur ulang filter</Button>
    </div>
  )
  const countText = loading ? 'Memuat produk…' : error ? 'Gagal memuat produk.' : !total ? 'Tidak ada produk yang sesuai dengan filter.' : total <= visible.length ? `Ditemukan ${total} produk.` : `Menampilkan ${visible.length} dari ${total} produk.`

  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], [title]]} />
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div><h1 className="text-3xl font-extrabold md:text-4xl">{title}</h1><p className="mt-1 text-sm text-muted" aria-live="polite">{countText}</p></div>
        <div className="flex gap-2">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari di katalog…" className="pl-10" />
          </div>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-44" aria-label="Urutkan">
            <option value="relevan">Paling relevan</option><option value="terbaru">Terbaru</option><option value="terlaris">Terlaris</option><option value="rating">Rating tertinggi</option>
            <option value="termurah">Harga terendah</option><option value="termahal">Harga tertinggi</option>
          </Select>
          <Button variant="outline" className="lg:hidden" onClick={() => setShowFilter(true)} aria-label="Filter"><SlidersHorizontal className="size-4" /></Button>
        </div>
      </div>
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">{filters}</aside>
        <div>
          {error ? (
            <div role="alert" className="rounded-2xl border border-line bg-white p-8 text-center"><AlertCircle className="mx-auto size-6 text-danger" /><p className="mt-2 text-sm text-danger">{error}</p><Button className="mt-4" variant="outline" onClick={() => setNonce((n) => n + 1)}>Coba lagi</Button></div>
          ) : loading && !list.length ? (
            <div role="status" className="grid place-items-center py-24 text-sm text-muted"><span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin text-sage" />Memuat produk…</span></div>
          ) : list.length ? (
            <>
              <div className={cx('grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity md:grid-cols-3', loading && 'opacity-50')}>{visible.map((p) => <ProductCard key={p.id} p={p} />)}</div>
              <div className="mt-10 flex flex-col items-center gap-3">
                <p className="text-sm text-muted tabular-nums">Menampilkan {visible.length} dari {total} produk</p>
                <div className="h-1 w-48 overflow-hidden rounded-full bg-line"><div className="h-full bg-sage transition-all" style={{ width: `${(visible.length / Math.max(1, total)) * 100}%` }} /></div>
                {pageNo < lastPage && <Button variant="outline" loading={more} onClick={() => setWanted({ sig, n: pageNo + 1 })}>Muat Lebih Banyak ({Math.min(PAGE_SIZE, total - visible.length)} lagi)</Button>}
              </div>
            </>
          ) : <Empty title="Tidak ada produk yang sesuai dengan filter" text="Coba kata kunci lain atau longgarkan filter Anda." action={active && <Button onClick={reset}>Hapus semua filter</Button>} />}
        </div>
      </div>
      <Modal open={showFilter} onClose={() => setShowFilter(false)} title="Filter">{filters}<Button className="mt-4 w-full" onClick={() => setShowFilter(false)}>Tampilkan {total} produk</Button></Modal>
    </Wrap>
  )
}

export default Catalog
