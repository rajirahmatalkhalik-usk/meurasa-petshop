/**
 * Kerangka dashboard (sidebar + header) untuk penjual dan admin.
 */

import { type ReactNode, useState } from 'react'
import { ExternalLink, LogOut, Menu, Package, X } from 'lucide-react'
import { Button, Logo, Overlay } from '@/components/ui'
import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export type NavItem = [string, string, typeof Package, string?]

export function Shell({ path, nav, title, children }: { path: string; nav: NavItem[]; title: string; children: ReactNode }) {
  const { user, logout } = useStore()
  const [open, setOpen] = useState(false)
  const active = nav.filter(([, to]) => path === to || path.startsWith(to + '/')).sort((a, b) => b[1].length - a[1].length)[0]?.[1]
  const side = (
    <div className="flex h-full flex-col">
      <button onClick={() => go('/')} className="shrink-0 self-start px-5 pt-5"><Logo className="h-11" /></button>
      <p className="mx-5 mt-6 mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{user?.role === 'admin' ? 'Administrator' : 'Penjual'}</p>
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-3">
        {nav.map(([l, to, I]) => (
          <button key={to} onClick={() => { go(to); setOpen(false) }} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', active === to ? 'bg-sage text-cream' : 'text-ink/75 hover:bg-cream-deep')}>
            <I className="size-4" />{l}
          </button>
        ))}
      </nav>
      <div className="m-3 shrink-0 rounded-2xl bg-cream-deep p-3">
        <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-sage text-sm font-bold text-cream">{user?.name[0]}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user?.name}</p><p className="truncate text-xs text-muted">{user?.email}</p></div></div>
        <div className="mt-3 flex gap-2"><Button size="sm" variant="outline" className="flex-1" onClick={() => go('/')}><ExternalLink className="size-3.5" />Toko</Button><Button size="sm" variant="danger" onClick={logout} aria-label="Keluar"><LogOut className="size-3.5" /></Button></div>
      </div>
    </div>
  )
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-white lg:block">{side}</aside>
      <Overlay open={open} onClose={() => setOpen(false)} placement="left" closeOnDesktop>
        <aside role="dialog" aria-modal="true" aria-label="Menu dashboard" className="slide-in-left relative z-10 h-viewport w-72 max-w-[85vw] bg-white shadow-2xl">
          <button onClick={() => setOpen(false)} className="absolute right-3 top-4 z-10 grid size-10 place-items-center rounded-full hover:bg-cream-deep" aria-label="Tutup menu"><X className="size-5" /></button>
          {side}
        </aside>
      </Overlay>
      <main className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-cream/90 px-4 backdrop-blur md:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="size-5" /></button>
          <h1 className="text-lg font-extrabold">{title}</h1>
          <span className="ml-auto hidden text-xs text-muted md:block">{tgl(new Date().toISOString(), true)}</span>
        </header>
        <div className="fade-in p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}

export default Shell
