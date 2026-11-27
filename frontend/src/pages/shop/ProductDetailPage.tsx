/**
 * Detail produk — URL: #/produk/:id
 */

import { useState } from 'react'
import { Heart, Minus, Plus, Store, Truck } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductCard } from '@/components/product/ProductCard'
import { ProductImage } from '@/components/product/ProductImage'
import { ReviewBody } from '@/components/review/ReviewBody'
import { Badge, Button, Card, Empty, SectionHead, Stars } from '@/components/ui'
import { cx } from '@/lib/cx'
import { rp, tgl } from '@/lib/format'
import { productImages } from '@/lib/image'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function ProductDetail({ id }: { id: number }) {
  const { db, product, rating, addToCart, toggleWish, user, catName, animalName } = useStore()
  const p = product(id)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState<'deskripsi' | 'ulasan'>('deskripsi')
  const [star, setStar] = useState(0)
  const [shot, setShot] = useState(0)
  if (!p) return <Wrap className="py-20"><Empty title="Produk tidak ditemukan" text="Produk mungkin sudah dihapus." action={<Button onClick={() => go('/produk')}>Ke katalog</Button>} /></Wrap>
  const r = rating(p.id)
  const reviews = db.reviews.filter((x) => x.productId === p.id && x.status === 'tampil')
  const shownReviews = star ? reviews.filter((x) => x.rating === star) : reviews
  const related = db.products.filter((x) => x.animal === p.animal && x.id !== p.id && x.status === 'aktif').slice(0, 4)
  const eligible = user && db.orders.filter((o) => o.userId === user.id && o.status === 'selesai' && o.items.some((i) => i.productId === p.id) && !db.reviews.some((x) => x.orderId === o.id && x.productId === p.id))
  const animal = { id: p.animal, name: animalName(p.animal) }
  const cat = { id: p.category, name: catName(p.category) }
  const banda = db.shipping.methods.find((m) => m.id === 'meurasa-ba')!, sekitar = db.shipping.methods.find((m) => m.id === 'meurasa-sekitar')!
  const volKg = (p.ship.l * p.ship.w * p.ship.h) / db.shipping.volumetricDivisor

  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], [animal.name, `/produk?hewan=${animal.id}`], [cat.name, `/produk?kategori=${cat.id}`], [p.name]]} />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          {(() => { const gal = productImages(p); const cur = gal[Math.min(shot, gal.length - 1)]; return <>
            <ProductImage p={p} src={cur} className="aspect-square rounded-[28px]" />
            {gal.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">{gal.map((g, i) => (
              <button key={i} onClick={() => setShot(i)} aria-label={`Gambar ${i + 1}`} className={cx('shrink-0 overflow-hidden rounded-xl border-2', i === Math.min(shot, gal.length - 1) ? 'border-sage' : 'border-transparent opacity-70 hover:opacity-100')}>
                <ProductImage p={p} src={g} className="size-16 md:size-20" /></button>))}</div>}
          </> })()}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{p.brand} · {p.sku}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight md:text-[34px]">{p.name}</h1>
          <div className="mt-3 flex items-center gap-2 text-sm text-muted">{r.count ? <><Stars value={r.avg} />{r.avg.toFixed(1)} ({r.count} ulasan)</> : 'Belum ada ulasan'} · {p.sold} terjual</div>
          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold tabular-nums">{rp(p.price)}</span>
            {p.compareAt && <><span className="text-muted line-through tabular-nums">{rp(p.compareAt)}</span><Badge tone="orange">Hemat {rp(p.compareAt - p.price)}</Badge></>}
          </div>
          <div className="mt-6 flex flex-wrap gap-2"><Badge>{animal.name}</Badge><Badge tone="muted">{cat.name}</Badge><Badge tone="muted">{p.size ?? p.weight}</Badge></div>
          <div className="mt-8 flex items-center gap-3">
            <div className="flex h-12 items-center rounded-full border border-line bg-white">
              <button className="grid size-12 place-items-center hover:text-sage" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Kurangi"><Minus className="size-4" /></button>
              <span className="w-8 text-center font-bold tabular-nums">{qty}</span>
              <button className="grid size-12 place-items-center hover:text-sage disabled:opacity-30" disabled={qty >= p.stock} onClick={() => setQty(Math.min(p.stock, qty + 1))} aria-label="Tambah"><Plus className="size-4" /></button>
            </div>
            <span className={cx('text-sm', p.stock === 0 ? 'text-danger' : 'text-muted')}>{p.stock === 0 ? 'Stok habis' : `Stok ${p.stock}`}</span>
          </div>
          <div className="mt-4 flex gap-3">
            <Button size="lg" className="flex-1" disabled={!p.stock} onClick={() => addToCart(p.id, qty)}>Tambah ke keranjang</Button>
            <Button size="lg" variant="accent" disabled={!p.stock} onClick={async () => { if (await addToCart(p.id, qty)) go('/keranjang') }}>Beli</Button>
            <Button size="lg" variant="outline" onClick={() => toggleWish(p.id)} aria-label="Wishlist"><Heart className={cx('size-5', db.wishlist.includes(p.id) && 'fill-orange text-orange')} /></Button>
          </div>
          <div className="mt-8 space-y-3 rounded-2xl border border-line bg-white p-5 text-sm">
            <p className="flex gap-3"><Truck className="size-5 shrink-0 text-sage" /><span><b>Kurir Meurasa</b> — Banda Aceh {rp(banda.min)}–{rp(banda.max)}, sekitar Banda Aceh {rp(sekitar.min)}–{rp(sekitar.max)}. Tarif pasti dihitung saat checkout (simulasi).</span></p>
            <p className="flex gap-3"><Store className="size-5 shrink-0 text-sage" /><span><b>Ambil di toko</b> — {db.shops[0].address}</span></p>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <div className="flex gap-6 border-b border-line">
          {(['deskripsi', 'ulasan'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cx('-mb-px border-b-2 pb-3 text-sm font-bold capitalize', tab === t ? 'border-sage text-sage' : 'border-transparent text-muted hover:text-ink')}>
              {t === 'ulasan' ? `Ulasan (${reviews.length})` : 'Deskripsi'}
            </button>
          ))}
        </div>
        {tab === 'deskripsi' ? (
          <div className="grid gap-8 py-6 lg:grid-cols-[1fr_340px]">
            <div className="max-w-2xl text-[15px] leading-relaxed text-ink/80">
              <p>{p.description}</p>
              <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-muted">Merek</dt><dd>{p.brand}</dd>
                <dt className="text-muted">Berat/ukuran</dt><dd>{p.size ? <>{p.size}<span className="block text-muted">Berat {p.weight}</span></> : p.weight}</dd>
                <dt className="text-muted">Untuk</dt><dd>{animal.name}</dd><dt className="text-muted">SKU</dt><dd>{p.sku}</dd>
              </dl>
            </div>
            <div className="h-fit rounded-2xl border border-dashed border-line bg-white/60 p-5 text-sm">
              <p className="flex items-center justify-between font-bold">Data pengiriman {p.ship.simulated && <Badge tone="orange">Simulasi</Badge>}</p>
              <dl className="mt-3 grid grid-cols-2 gap-y-1.5"><dt className="text-muted">Berat kirim</dt><dd className="tabular-nums">{(p.ship.grams / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg</dd>
                <dt className="text-muted">Dimensi paket</dt><dd className="tabular-nums">{p.ship.l} × {p.ship.w} × {p.ship.h} cm</dd>
                <dt className="text-muted">Berat volumetrik</dt><dd className="tabular-nums">{volKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg</dd></dl>
              <p className="mt-3 text-xs text-muted">Dipakai hanya untuk estimasi ongkir (P × L × T ÷ {db.shipping.volumetricDivisor}). Nilai perkiraan, bukan hasil penimbangan.</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 py-6 lg:grid-cols-[1fr_320px]">
            <div>
              <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">{[0, 5, 4, 3, 2, 1].map((n) => <button key={n} onClick={() => setStar(n)} className={cx('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold', star === n ? 'border-ink bg-ink text-cream' : 'border-line bg-white text-muted')}>{n ? `${n} bintang (${reviews.filter((x) => x.rating === n).length})` : 'Semua'}</button>)}</div>
              <div className="divide-y divide-line">
                {shownReviews.length ? shownReviews.map((x) => {
                  return (
                    <div key={x.id} className="py-5 first:pt-0">
                      <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-sage-soft text-sm font-bold text-sage">{(x.userName ?? 'P')[0]}</span>
                        <div><p className="text-sm font-semibold">{x.userName ?? 'Pengguna'}</p><p className="text-xs text-muted">{tgl(x.date)}{x.orderId && ' · Pembeli terverifikasi'}</p></div><span className="ml-auto"><Stars value={x.rating} /></span></div>
                      <ReviewBody r={x} colored={p.colorVariants} />
                    </div>
                  )
                }) : <Empty title="Belum ada ulasan" text={star ? 'Tidak ada ulasan dengan rating ini.' : 'Jadilah yang pertama mengulas produk ini.'} />}
              </div>
            </div>
            <Card className="h-fit p-5">
              <p className="font-bold">Tulis ulasan</p>
              {!user ? <p className="mt-2 text-sm text-muted">Silakan <button className="font-semibold text-sage underline" onClick={() => go('/masuk')}>masuk</button> untuk mengulas.</p>
                : eligible && eligible.length ? <><p className="mt-2 text-sm text-muted">Anda memiliki {eligible.length} pesanan selesai berisi produk ini yang belum diulas.</p><Button className="mt-3 w-full" onClick={() => go(`/pesanan?ulas=${eligible[0].id}`)}>Ulas dari Riwayat Pesanan</Button></>
                : <p className="mt-2 text-sm text-muted">Ulasan dapat ditulis dari Riwayat Pesanan setelah pesanan berisi produk ini berstatus Selesai. Ulasan baru ditampilkan setelah dimoderasi.</p>}
            </Card>
          </div>
        )}
      </div>

      {related.length > 0 && <div className="mt-12"><SectionHead title={`Lainnya untuk ${animal.name}`} /><div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div></div>}
    </Wrap>
  )
}

export default ProductDetail
