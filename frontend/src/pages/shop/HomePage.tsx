/**
 * Halaman beranda — URL: #/
 */

import { ArrowRight, Leaf, MapPin, ShieldCheck, Store, Truck } from 'lucide-react'
import { Wrap } from '@/components/layout/PageWrap'
import { ProductCard } from '@/components/product/ProductCard'
import { Badge, Button, SectionHead } from '@/components/ui'
import { rp } from '@/lib/format'
import { img, PLACEHOLDER_IMG } from '@/lib/image'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Home() {
  const { db, activeAnimals, activeCats } = useStore()
  const best = [...db.products].filter((p) => p.status === 'aktif').sort((a, b) => b.sold - a.sold).slice(0, 8)
  const promo = db.products.filter((p) => p.compareAt && p.status === 'aktif').slice(0, 4)
  return (
    <div className="fade-in">
      {/* Hero */}
      <Wrap className="pt-6 md:pt-10">
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="relative overflow-hidden rounded-[28px] bg-sage px-7 py-10 text-cream md:px-12 md:py-16">
            <div className="absolute -right-24 -top-24 size-80 rounded-full bg-orange/90" />
            <div className="absolute -right-10 top-24 size-40 rounded-full border-[18px] border-cream/10" />
            <div className="relative max-w-md">
              <Badge tone="orange"><MapPin className="size-3" /> Banda Aceh & Aceh Besar</Badge>
              <h1 className="mt-5 text-[clamp(2.1rem,4.6vw,3.6rem)] font-extrabold leading-[1.02]">
                Rawat dengan Cinta,<br /><span className="text-orange">Manjakan</span> dengan Rasa.
              </h1>
              <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-cream/80">
                Kebutuhan kucing, burung, ikan hias, kelinci, hamster, dan marmut — dikirim kurir kami sendiri, sering sampai di hari yang sama.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button variant="accent" size="lg" onClick={() => go('/produk')}>Belanja sekarang <ArrowRight className="size-4" /></Button>
                <Button size="lg" className="bg-cream/10 hover:bg-cream/20" onClick={() => go('/produk?hewan=kucing')}>Untuk kucing</Button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:grid-rows-[1.3fr_1fr]">
            <div className="relative overflow-hidden rounded-[28px] bg-cream-deep max-lg:aspect-square">
              <img src="/images/cuking.png" alt="Meurasa Pet Shop" className="h-full w-full" />
              <div className="absolute bottom-4 left-4 rounded-2xl bg-cream/95 px-4 py-3 backdrop-blur">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Paling dicari</p>
                <p className="font-bold">Pasir & makanan kucing</p>
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-[28px] bg-orange-soft p-6">
              <Truck className="size-7 text-orange-deep" />
              <div>
                <p className="text-2xl font-extrabold leading-tight">Gratis ongkir</p>
                <p className="mt-1 text-sm text-ink/70">se-Banda Aceh untuk belanja di atas {rp(db.settings.freeShipMin)}</p>
              </div>
            </div>
          </div>
        </div>
      </Wrap>

      {/* Animals */}
      <Wrap className="mt-16">
        <SectionHead eyebrow="Belanja per hewan" title="Untuk sahabat kecil di rumah" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-6 md:px-0">
          {activeAnimals.map((a) => (
            <button key={a.id} onClick={() => go(`/produk?hewan=${a.id}`)} className="group w-36 shrink-0 text-left md:w-auto">
              <div className="aspect-square overflow-hidden rounded-full border-4 border-white bg-cream-deep shadow-soft">
                {img(a.image)
                  ? <img src={img(a.image)!} alt={a.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                  : <img src={PLACEHOLDER_IMG} alt={a.name} className="h-full w-full object-contain p-8 opacity-40 grayscale transition duration-500 group-hover:scale-110" />}
              </div>
              <p className="mt-3 text-center font-bold group-hover:text-sage">{a.name}</p>
              <p className="text-center text-xs text-muted">{a.blurb}</p>
            </button>
          ))}
        </div>
      </Wrap>

      {/* Best sellers */}
      <Wrap className="mt-16">
        <SectionHead eyebrow="Terlaris minggu ini" title="Pilihan pelanggan Meurasa"
          action={<Button variant="ghost" onClick={() => go('/produk?urut=terlaris')}>Lihat semua <ArrowRight className="size-4" /></Button>} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{best.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </Wrap>

      {/* Categories */}
      <Wrap className="mt-20">
        <div className="grid gap-8 rounded-[28px] border border-line bg-white p-6 md:p-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-deep">Kategori</p>
            <h2 className="mt-1.5 text-2xl font-extrabold md:text-[28px]">Semua yang dibutuhkan, di satu tempat.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">Kategori yang kami kurasi untuk hewan kecil — tanpa basa-basi, hanya produk yang benar-benar kami pakai dan rekomendasikan.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {activeCats.map((c, i) => {
              const n = db.products.filter((p) => p.category === c.id).length
              return (
                <button key={c.id} onClick={() => go(`/produk?kategori=${c.id}`)}
                  className="group flex min-h-28 flex-col justify-between rounded-2xl bg-cream p-4 text-left transition hover:bg-sage hover:text-cream">
                  <span className="text-xs font-bold tabular-nums text-muted group-hover:text-cream/60">{String(i + 1).padStart(2, '0')}</span>
                  <span><span className="block font-bold leading-tight">{c.name}</span><span className="text-xs text-muted group-hover:text-cream/70">{n} produk</span></span>
                </button>
              )
            })}
          </div>
        </div>
      </Wrap>

      {/* Promo */}
      <Wrap className="mt-20">
        <SectionHead eyebrow="Hemat bulan ini" title="Promo Oktober" action={<Button variant="ghost" onClick={() => go('/produk?promo=1')}>Semua promo <ArrowRight className="size-4" /></Button>} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{promo.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </Wrap>

      {/* Trust */}
      <Wrap className="mt-20">
        <div className="grid gap-px overflow-hidden rounded-[28px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Truck, 'Kurir sendiri', 'Antar hari yang sama untuk Banda Aceh bila pesan sebelum 15.00 WIB.'],
            [ShieldCheck, 'Produk original', 'Langsung dari distributor resmi, cek kedaluwarsa sebelum dikirim.'],
            [Store, 'Toko fisik di Lamprit', 'Ambil sendiri di toko atau konsultasi langsung dengan kami.'],
            [Leaf, 'Kemasan ramah', 'Kardus daur ulang dan tanpa plastik berlebih.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Truck
            return (
              <div key={t as string} className="bg-white p-6">
                <I className="size-6 text-sage" />
                <p className="mt-4 font-bold">{t as string}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{d as string}</p>
              </div>
            )
          })}
        </div>
      </Wrap>
    </div>
  )
}

export default Home
