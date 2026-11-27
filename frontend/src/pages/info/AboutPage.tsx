/**
 * Tentang Kami — URL: #/tentang
 */

import { Bird, Cat, Fish, Heart, MapPin, Rabbit, ShieldCheck, Truck } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { Button, Card } from '@/components/ui'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function About() {
  const { activeAnimals, shop, db } = useStore()
  const banda = db.shipping.districts.filter((d) => d.zone === 'banda').map((d) => d.name)
  const sekitar = db.shipping.districts.filter((d) => d.zone === 'sekitar').map((d) => d.name)
  const icons = [Cat, Bird, Fish, Rabbit]
  return (
    <div className="fade-in">
      <Wrap className="py-8">
        <Crumb items={[['Beranda', '/'], ['Tentang Kami']]} />
        <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-deep">Tentang Kami</p>
            <h1 className="mt-2 text-[clamp(2rem,4vw,3.2rem)] font-extrabold leading-[1.05]">Toko hewan kecil dari Lamprit, untuk Banda Aceh dan sekitarnya.</h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{shop.name} adalah toko perlengkapan hewan peliharaan di Banda Aceh. Kami membantu pemilik hewan mendapatkan pakan, perlengkapan kebersihan, kandang, dan aksesori yang tepat — tanpa harus berkeliling kota — lalu mengantarkannya dengan kurir kami sendiri.</p>
          </div>
          <img src="/brand/logo-vertical.png" alt="Meurasa Pet Shop" className="aspect-[4/3] w-full rounded-[28px] bg-cream-deep object-contain p-10" />
        </div>
      </Wrap>
      <Wrap className="mt-12 grid gap-4 md:grid-cols-3">
        {[[Heart, 'Tujuan layanan', 'Memudahkan pemilik hewan kecil memenuhi kebutuhan harian peliharaannya dengan produk yang jelas informasinya, harga transparan, dan pengiriman lokal yang bisa diandalkan.'],
          [ShieldCheck, 'Komitmen kenyamanan hewan', 'Kami memilih produk yang sesuai kebutuhan tiap jenis hewan, menuliskan berat/ukuran dengan jujur, dan mengemas pesanan agar aman sampai di rumah Anda.'],
          [Truck, 'Diantar kurir sendiri', 'Kurir Meurasa melayani Banda Aceh dan kecamatan sekitar di Aceh Besar. Tarif dihitung dari jarak dan berat paket.']].map(([I, t, d]) => {
          const Icon = I as typeof Heart
          return <Card key={t as string} className="p-6"><Icon className="size-6 text-sage" /><p className="mt-4 font-bold">{t as string}</p><p className="mt-1 text-sm leading-relaxed text-muted">{d as string}</p></Card>
        })}
      </Wrap>
      <Wrap className="mt-12">
        <div className="rounded-[28px] bg-sage p-7 text-cream md:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange">Hewan yang kami layani</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {activeAnimals.map((a, i) => { const I = icons[i % icons.length]; return <button key={a.id} onClick={() => go(`/produk?hewan=${a.id}`)} className="rounded-2xl bg-cream/10 p-4 text-left transition hover:bg-cream/20"><I className="size-5 text-orange" /><p className="mt-3 font-bold">{a.name}</p><p className="text-xs text-cream/70">{a.blurb}</p></button> })}
          </div>
          <p className="mt-5 text-xs text-cream/60">Kami tidak menjual produk untuk anjing.</p>
        </div>
      </Wrap>
      <Wrap className="mt-12 grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><p className="flex items-center gap-2 font-bold"><MapPin className="size-4 text-sage" />Wilayah layanan</p>
          <p className="mt-3 text-sm"><b>Banda Aceh:</b> <span className="text-muted">{banda.join(', ')}.</span></p>
          <p className="mt-2 text-sm"><b>Sekitar Banda Aceh (Aceh Besar):</b> <span className="text-muted">{sekitar.join(', ')}.</span></p>
          <p className="mt-3 text-xs text-muted">Alamat di luar daftar ini dapat memilih Ambil di Toko.</p></Card>
        <Card className="p-6"><p className="font-bold">Kunjungi toko</p><p className="mt-3 text-sm text-muted">{[shop.address, shop.hours, [shop.phone && `Telp ${shop.phone}`, shop.wa && `WA ${shop.wa}`].filter(Boolean).join(' · ')].filter(Boolean).map((line) => <span key={line} className="block">{line}</span>)}</p>
          <div className="mt-5 flex flex-wrap gap-2"><Button onClick={() => go('/produk')}>Lihat katalog</Button><Button variant="outline" onClick={() => go('/bantuan')}>Hubungi kami</Button></div></Card>
      </Wrap>
    </div>
  )
}

export default About
