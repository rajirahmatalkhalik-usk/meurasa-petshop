/**
 * Keranjang — URL: #/keranjang
 */

import { useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductImage } from '@/components/product/ProductImage'
import { Button, Card, Checkbox, Empty, Modal } from '@/components/ui'
import { cx } from '@/lib/cx'
import { rp } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Cart() {
  const { db, product, setQty, removeFromCart, toggleSelect, selectAll, user } = useStore()
  const [del, setDel] = useState<number | null>(null)
  const lines = db.cart.map((c) => ({ ...c, p: product(c.productId)! })).filter((l) => l.p)
  const isSel = (l: (typeof lines)[number]) => (l.selected ?? true) && l.p.stock > 0
  const sel = lines.filter(isSel)
  const selectable = lines.filter((l) => l.p.stock > 0)
  const allOn = selectable.length > 0 && sel.length === selectable.length
  const sub = sel.reduce((a, l) => a + l.p.price * l.qty, 0)
  const items = sel.reduce((a, l) => a + l.qty, 0)
  const left = db.settings.freeShipMin - sub
  const delP = del ? product(del) : undefined
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], ['Keranjang']]} />
      <h1 className="mb-8 text-3xl font-extrabold">Keranjang</h1>
      {!lines.length ? <Empty title="Keranjang Anda kosong" text="Yuk, isi dengan kebutuhan sahabat berbulu, bersirip, atau berbulu sayap Anda." action={<Button onClick={() => go('/produk')}>Mulai belanja</Button>} /> : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-4 rounded-2xl bg-orange-soft px-5 py-3.5 text-sm">
              {left > 0 ? <>Tambah <b className="tabular-nums">{rp(left)}</b> lagi (dari produk terpilih) untuk gratis ongkir Kurir Meurasa se-Banda Aceh.</> : <><b>Selamat!</b> Produk terpilih memenuhi syarat gratis ongkir Kurir Meurasa Banda Aceh.</>}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-orange transition-all" style={{ width: `${Math.min(100, (sub / db.settings.freeShipMin) * 100)}%` }} /></div>
            </div>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                <Checkbox on={allOn} onChange={() => selectAll(!allOn)} label={<b>{allOn ? 'Batalkan pilihan semua' : 'Pilih semua'}</b>} />
                <span className="text-sm text-muted tabular-nums">{sel.length} dari {lines.length} produk terpilih</span>
              </div>
              <div className="hidden grid-cols-[28px_1fr_110px_120px_110px_40px] gap-3 border-b border-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted md:grid">
                <span /><span>Produk</span><span className="text-right">Harga satuan</span><span className="text-center">Jumlah</span><span className="text-right">Subtotal</span><span />
              </div>
              <div className="divide-y divide-line">
                {lines.map((l) => {
                  const { p, qty } = l
                  return (
                    <div key={p.id} className={cx('grid grid-cols-[28px_1fr] items-center gap-3 p-4 md:grid-cols-[28px_1fr_110px_120px_110px_40px]', !isSel(l) && 'bg-cream/40')}>
                      <Checkbox on={isSel(l)} disabled={p.stock === 0} onChange={() => toggleSelect(p.id)} />
                      <div className="flex min-w-0 items-center gap-3">
                        <button onClick={() => go(`/produk/${p.id}`)} className="shrink-0"><ProductImage p={p} className="size-16 rounded-xl md:size-20" /></button>
                        <div className="min-w-0">
                          <p className="text-xs text-muted">{p.brand}</p>
                          <button onClick={() => go(`/produk/${p.id}`)} className="text-left text-sm font-semibold leading-snug hover:text-sage">{p.name}</button>
                          <p className="text-xs text-muted">{p.stock === 0 ? <span className="text-danger">Stok habis — tidak dapat dipilih</span> : `Stok ${p.stock}`}</p>
                          <p className="mt-1 text-sm font-bold tabular-nums md:hidden">{rp(p.price)} <span className="font-normal text-muted">/ pcs</span></p>
                        </div>
                      </div>
                      <p className="hidden text-right text-sm tabular-nums md:block">{rp(p.price)}</p>
                      <div className="col-start-2 flex items-center justify-between gap-3 md:col-start-auto md:justify-center">
                        <div className="flex h-9 items-center rounded-full border border-line bg-white">
                          <button className="grid size-9 place-items-center disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty(p.id, qty - 1)} aria-label="Kurangi"><Minus className="size-3.5" /></button>
                          <input value={qty} inputMode="numeric" aria-label="Jumlah" onChange={(e) => setQty(p.id, +e.target.value.replace(/\D/g, '') || 1)} className="w-9 bg-transparent text-center text-sm font-bold tabular-nums outline-none" />
                          <button className="grid size-9 place-items-center disabled:opacity-30" disabled={qty >= p.stock} onClick={() => setQty(p.id, qty + 1)} aria-label="Tambah"><Plus className="size-3.5" /></button>
                        </div>
                        <span className="text-sm font-bold tabular-nums md:hidden">{rp(p.price * qty)}</span>
                        <button className="text-muted hover:text-danger md:hidden" onClick={() => setDel(p.id)} aria-label="Hapus"><Trash2 className="size-4" /></button>
                      </div>
                      <p className="hidden text-right font-bold tabular-nums md:block">{rp(p.price * qty)}</p>
                      <button className="hidden size-9 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger md:grid" onClick={() => setDel(p.id)} aria-label="Hapus"><Trash2 className="size-4" /></button>
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>
          <Card className="h-fit p-6 lg:sticky lg:top-24">
            <p className="font-bold">Ringkasan belanja</p>
            {sel.length ? (
              <ul className="mt-4 space-y-2 text-sm">
                {sel.map(({ p, qty }) => <li key={p.id} className="flex justify-between gap-3"><span className="min-w-0 text-ink/80"><span className="line-clamp-1">{p.name}</span> <span className="text-muted">({qty})</span></span><span className="shrink-0 tabular-nums">{rp(p.price * qty)}</span></li>)}
              </ul>
            ) : <p className="mt-4 text-sm text-muted">Belum ada produk yang dipilih.</p>}
            <div className="mt-4 flex justify-between border-t border-line pt-4 text-sm text-muted"><span>Total item</span><span className="tabular-nums">{items} barang</span></div>
            <div className="mt-2 flex justify-between font-extrabold"><span>Total</span><span className="tabular-nums">{rp(sub)}</span></div>
            <p className="mt-2 text-xs text-muted">Ongkos kirim dan voucher dihitung di halaman checkout.</p>
            <Button size="lg" className="mt-5 w-full" disabled={!sel.length} onClick={() => go(user ? '/checkout' : '/masuk?lanjut=/checkout')}>Checkout ({sel.length})</Button>
            {!sel.length && <p className="mt-2 text-center text-xs text-danger">Pilih minimal satu produk untuk checkout.</p>}
          </Card>
        </div>
      )}
      <Modal open={!!del} onClose={() => setDel(null)} title="Hapus produk dari keranjang?">
        <p className="text-sm text-muted">“{delP?.name}” akan dihapus dari keranjang Anda.</p>
        <div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Batal</Button><Button variant="danger" onClick={() => { removeFromCart(del!); setDel(null) }}>Ya, hapus produk</Button></div>
      </Modal>
    </Wrap>
  )
}

export default Cart
