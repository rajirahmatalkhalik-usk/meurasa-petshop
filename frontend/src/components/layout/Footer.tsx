import { Clock, MapPin, Phone } from 'lucide-react'
import { InstagramIcon, Logo, TiktokIcon } from '@/components/ui'
import { STORE } from '@/config/site'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

function Footer() {
  const { shop } = useStore()
  const nav: [string, string][] = [['Beranda', '/'], ['Katalog Produk', '/produk'], ['Tentang Kami', '/tentang'], ['Pusat Bantuan & Keluhan', '/bantuan']]
  const socials = [['Instagram', shop.instagram, InstagramIcon], ['TikTok', shop.tiktok, TiktokIcon]].filter(([, u]) => u) as [string, string, typeof InstagramIcon][]
  const L = ({ items }: { items: [string, string][] }) => <>{items.map(([l, to]) => <button key={to} onClick={() => go(to)} className="block py-1 text-left text-sm text-cream/80 hover:text-cream">{l}</button>)}</>
  const H = ({ children }: { children: React.ReactNode }) => <p className="mb-3 text-xs font-bold uppercase tracking-wider text-orange">{children}</p>
  return (
    <footer className="mt-24 bg-sage-deep text-cream">
      {/* Mobile: 1 kolom · tablet: 2×2 · desktop (lg+): 4 kolom dalam satu baris */}
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:grid-cols-2 md:px-8 lg:grid-cols-[1.15fr_0.9fr_1.35fr_1fr] lg:gap-8 xl:gap-12">
        <div className="min-w-0">
          <div className="w-fit rounded-2xl bg-cream p-3.5"><Logo variant="vertical" className="w-28" /></div>
          <p className="mt-5 max-w-[16rem] text-sm leading-relaxed text-cream/70">{STORE.tagline} Melayani Banda Aceh dan Aceh Besar.</p>
        </div>
        <div className="min-w-0">
          <H>Navigasi/Halaman</H>
          <L items={nav} />
        </div>
        <div className="min-w-0 space-y-3 text-sm text-cream/80">
          <H>Toko kami</H>
          {shop?.address && <p className="flex gap-2.5 break-words"><MapPin className="mt-0.5 size-4 shrink-0" /><span className="min-w-0">{shop.address}</span></p>}
          {(shop?.phone || shop?.wa) && <p className="flex gap-2.5"><Phone className="mt-0.5 size-4 shrink-0" /><span className="min-w-0">{shop.phone}{shop.wa && <span className="block">WA {shop.wa}</span>}</span></p>}
          {shop?.hours && <p className="flex gap-2.5"><Clock className="mt-0.5 size-4 shrink-0" /><span className="min-w-0">{shop.hours.split(' · ').map((h) => <span key={h} className="block">{h}</span>)}</span></p>}
        </div>
        <div className="min-w-0">
          <H>Media sosial</H>
          <div className="flex flex-col gap-2">
            {socials.map(([name, url, Icon]) => (
              <a key={name} href={/^https?:\/\//.test(url) ? url : `https://${url}`} target="_blank" rel="noopener noreferrer" className="flex w-full max-w-[15rem] items-center gap-2.5 rounded-xl border border-cream/15 px-3 py-2 text-left transition hover:border-cream/40">
                <Icon className="size-4 shrink-0" /><span className="min-w-0"><b className="block text-[13px]">{name}</b><span className="block truncate text-[11px] text-cream/55">{url.replace(/^https?:\/\//, '')}</span></span>
              </a>
            ))}
            {!socials.length && <p className="text-sm text-cream/60">Belum ada akun media sosial.</p>}
          </div>
        </div>
      </div>
      <div className="border-t border-cream/10 px-4 py-5 text-center text-xs text-cream/50">© 2026 Meurasa Pet Shop · Ongkos kirim dihitung otomatis berdasarkan jarak dan berat.</div>
    </footer>
  )
}

export default Footer
