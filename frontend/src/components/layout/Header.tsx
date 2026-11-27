import { useState } from 'react'
import { Bell, Heart, LayoutDashboard, LifeBuoy, LogOut, Menu, Package, Search, Settings, ShoppingBag, Star, User, X } from 'lucide-react'
import { Button, Logo, Overlay } from '@/components/ui'
import { cx } from '@/lib/cx'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

function Header({ path }: { path: string }) {
  const { db, user, logout, activeAnimals, activeCats } = useStore()
  const [q, setQ] = useState('')
  const unread = user ? db.notifs.filter((n) => n.userId === user.id && !n.read).length : 0
  const [menu, setMenu] = useState(false)
  const [acct, setAcct] = useState(false)
  const count = db.cart.reduce((a, c) => a + c.qty, 0)
  const search = (e: React.FormEvent) => { e.preventDefault(); go(`/produk?q=${encodeURIComponent(q)}`); setMenu(false) }
  const IconBtn = ({ to, label, children, badge }: { to: string; label: string; children: React.ReactNode; badge?: number }) => (
    <button onClick={() => go(to)} aria-label={label} className="relative grid size-10 place-items-center rounded-full transition hover:bg-cream-deep">
      {children}{!!badge && <span className="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-orange px-1 text-[10px] font-bold text-ink">{badge}</span>}
    </button>
  )
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="bg-sage px-4 py-2 text-center text-xs font-medium text-cream">{db.settings.maintenance ? '⚠ Toko sedang dalam pemeliharaan — pesanan mungkin diproses lebih lambat.' : db.settings.banner}</div>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 md:h-[72px] md:px-8">
        <button className="lg:hidden" onClick={() => setMenu(true)} aria-label="Menu"><Menu className="size-5" /></button>
        <button onClick={() => go('/')} className="shrink-0"><Logo className="h-10 md:h-12" /></button>
        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          {[['Semua produk', '/produk'], ['Kucing', '/produk?hewan=kucing'], ['Ikan hias', '/produk?hewan=ikan'], ['Promo', '/produk?promo=1'], ['Tentang Kami', '/tentang']].map(([l, to]) => (
            <button key={to} onClick={() => go(to)} className={cx('rounded-full px-3.5 py-2 text-sm font-semibold transition hover:bg-cream-deep', path === to && 'text-sage')}>{l}</button>
          ))}
        </nav>
        <form onSubmit={search} className="relative ml-auto hidden max-w-xs flex-1 md:block">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pakan, pasir, kandang…" className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm outline-none focus:border-sage focus:ring-4 focus:ring-sage/10" />
        </form>
        <div className="ml-auto flex items-center md:ml-0">
          {user && <IconBtn to="/notifikasi" label="Notifikasi" badge={unread}><Bell className="size-5" /></IconBtn>}
          <IconBtn to="/wishlist" label="Wishlist" badge={db.wishlist.length}><Heart className="size-5" /></IconBtn>
          <IconBtn to="/keranjang" label="Keranjang" badge={count}><ShoppingBag className="size-5" /></IconBtn>
          {user ? (
            <div className="relative">
              <button onClick={() => setAcct(!acct)} className="ml-1 grid size-9 place-items-center rounded-full bg-sage text-sm font-bold text-cream" aria-label="Akun">{user.name[0]}</button>
              {acct && (
                <div className="fade-in absolute right-0 top-12 w-60 rounded-2xl border border-line bg-white p-2 shadow-xl" onMouseLeave={() => setAcct(false)}>
                  <p className="px-3 py-2 text-sm font-bold">{user.name}<span className="block text-xs font-normal capitalize text-muted">{user.role}</span></p>
                  {(user.role === 'pembeli'
                    ? [['Pesanan saya', '/pesanan', Package], ['Profil & alamat', '/akun', User], ['Ulasan saya', '/akun?tab=ulasan', Star], ['Pengaturan notifikasi', '/akun?tab=notifikasi', Settings], ['Notifikasi', '/notifikasi', Bell], ['Pesan bantuan', '/bantuan', LifeBuoy], ['Wishlist', '/wishlist', Heart]]
                    : [['Dashboard', user.role === 'admin' ? '/admin' : '/penjual', LayoutDashboard]]
                  ).map(([l, to, I]) => {
                    const Icon = I as typeof User
                    return <button key={to as string} onClick={() => { go(to as string); setAcct(false) }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-cream"><Icon className="size-4 text-sage" />{l as string}</button>
                  })}
                  <button onClick={() => { setAcct(false); logout() }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-danger hover:bg-danger/5"><LogOut className="size-4" />Keluar</button>
                </div>
              )}
            </div>
          ) : <Button size="sm" className="ml-2" onClick={() => go('/masuk')}>Masuk</Button>}
        </div>
      </div>
      <Overlay open={menu} onClose={() => setMenu(false)} placement="left" closeOnDesktop>
          <aside role="dialog" aria-modal="true" aria-label="Menu" className="slide-in-left relative z-10 flex h-viewport w-80 max-w-[85vw] flex-col bg-cream shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-line/70 px-5 py-4"><Logo className="h-10" /><button onClick={() => setMenu(false)} className="grid size-10 place-items-center rounded-full hover:bg-cream-deep" aria-label="Tutup menu"><X className="size-5" /></button></div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-5">
            <form onSubmit={search} className="relative mb-6"><Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk…" className="h-11 w-full rounded-full border border-line bg-white pl-10 text-sm outline-none" /></form>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Halaman</p>
            {[['Beranda', '/'], ['Semua produk', '/produk'], ['Promo', '/produk?promo=1'], ['Tentang Kami', '/tentang'], ['Bantuan', '/bantuan']].map(([l, to]) => <button key={to} onClick={() => { go(to); setMenu(false) }} className="block w-full py-2 text-left font-semibold">{l}</button>)}
            <p className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-muted">Hewan</p>
            {activeAnimals.map((a) => <button key={a.id} onClick={() => { go(`/produk?hewan=${a.id}`); setMenu(false) }} className="block w-full py-2 text-left font-semibold">{a.name}</button>)}
            <p className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-muted">Kategori</p>
            {activeCats.map((c) => <button key={c.id} onClick={() => { go(`/produk?kategori=${c.id}`); setMenu(false) }} className="block w-full py-2 text-left text-sm">{c.name}</button>)}
            </div>
          </aside>
      </Overlay>
    </header>
  )
}

export default Header
