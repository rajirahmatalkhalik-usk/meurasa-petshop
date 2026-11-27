/**
 * Checkout (alamat, kurir, voucher, pembayaran) — URL: #/checkout
 */

import { useState } from 'react'
import { Check } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { ProductImage } from '@/components/product/ProductImage'
import { Badge, BrandChip, Button, Card, Empty, Input, SimBadge } from '@/components/ui'
import { CHANNEL_COLOR, COD_ID, PAYMENT_GROUP_LABEL } from '@/constants'
import { cx } from '@/lib/cx'
import { rp } from '@/lib/format'
import { quote } from '@/lib/shipping'
import { checkVoucher } from '@/lib/voucher'
import { AddressModal } from '@/pages/account/AddressModal'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Checkout() {
  const { db, user, product, placeOrder, meta } = useStore()
  const cfg = db.shipping
  const mine = db.addresses.filter((a) => a.userId === user!.id)
  const [addr, setAddr] = useState(mine.find((a) => a.primary)?.id ?? mine[0]?.id)
  const address = mine.find((a) => a.id === addr)
  const district = cfg.districts.find((d) => d.name === address?.district)
  const lines = db.cart.filter((c) => (c.selected ?? true)).map((c) => ({ ...c, p: product(c.productId)! })).filter((l) => l.p && l.p.stock > 0)
  const sub = lines.reduce((a, l) => a + l.p.price * l.qty, 0)
  const quotes = cfg.methods.map((m) => quote(cfg, district, lines, m))
  const [methodId, setMethodId] = useState('')
  const q = quotes.find((x) => x.method.id === methodId && x.available) ?? quotes.find((x) => x.available && x.method.id !== 'ambil') ?? quotes.find((x) => x.available)!
  const freeShip = q.method.id === 'meurasa-ba' && sub >= db.settings.freeShipMin
  const ship = freeShip ? 0 : q.price
  const channels = meta.payment.channels
  const [pay, setPay] = useState('')   // id kanal (mis. "bca", "alfamart") atau "cod"
  const channel = channels.find((c) => c.id === pay)
  const payLabel = pay === COD_ID ? meta.payment.codLabel : channel?.label ?? ''
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState<string | null>(null)
  const [vErr, setVErr] = useState('')
  const voucher = db.vouchers.find((v) => v.code === applied)
  const vc = applied ? checkVoucher(voucher, sub) : null
  const discount = vc?.ok ? vc.discount : 0
  const otherFees = 0
  const total = sub - discount + ship + otherFees
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  if (!lines.length) return <Wrap className="py-20"><Empty title="Tidak ada produk terpilih" text="Pilih produk di keranjang untuk melanjutkan checkout." action={<Button onClick={() => go('/keranjang')}>Ke keranjang</Button>} /></Wrap>

  const applyVoucher = () => {
    const c = code.trim().toUpperCase(); setVErr('')
    if (!c) return setVErr('Masukkan kode voucher.')
    const r = checkVoucher(db.vouchers.find((v) => v.code === c), sub)
    if (!r.ok) { setApplied(null); return setVErr(r.reason) }
    setApplied(c); setCode(c)
  }
  const submit = async () => {
    setErr('')
    if (!address) return setErr('Pilih atau tambahkan alamat terlebih dahulu.')
    if (!q?.available) return setErr('Metode pengiriman tidak tersedia untuk alamat ini.')
    if (!pay) return setErr('Pilih metode pembayaran terlebih dahulu.')
    if (pay !== COD_ID && !channel) return setErr('Metode pembayaran tidak tersedia.')
    setLoading(true)
    const o = await placeOrder({ addressId: address.id, methodId: q.method.id, payment: pay, voucher: vc?.ok ? applied! : undefined })
    setLoading(false)
    if (typeof o === 'string') return setErr(o)
    go(o.status === 'menunggu_pembayaran' ? `/bayar/${o.id}` : `/pesanan/${o.id}/sukses`)
  }
  const Opt = ({ on, onClick, disabled, children }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
    <button type="button" disabled={disabled} onClick={onClick} className={cx('flex w-full items-start gap-3 rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:bg-cream/60 disabled:opacity-70', on ? 'border-sage bg-sage-soft/50 ring-1 ring-sage' : 'border-line bg-white hover:border-sage/50')}>
      <span className={cx('mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border-2', on ? 'border-sage' : 'border-line')}>{on && <span className="size-2 rounded-full bg-sage" />}</span>
      <span className="min-w-0 flex-1 text-sm">{children}</span>
    </button>
  )
  const samedayDistricts = cfg.districts.filter((d) => d.sameday).map((d) => d.name)
  const activeVouchers = db.vouchers.filter((v) => checkVoucher(v, Number.MAX_SAFE_INTEGER).ok)
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Keranjang', '/keranjang'], ['Checkout']]} />
      <h1 className="mb-8 text-3xl font-extrabold">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          <section><h2 className="mb-3 font-bold">1. Alamat pengiriman</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {mine.map((a) => <Opt key={a.id} on={addr === a.id} onClick={() => { setAddr(a.id); setMethodId('') }}><b>{a.label}</b> {a.primary && <Badge>Utama</Badge>}<br />{a.recipient} · {a.phone}<br /><span className="text-muted">{a.street}, {a.district}, {a.city} {a.postal}</span></Opt>)}
              <button onClick={() => setAddOpen(true)} className="rounded-xl border border-dashed border-line p-4 text-sm font-semibold text-sage hover:bg-white">+ Tambah alamat baru</button>
            </div>
          </section>
          <section><h2 className="mb-3 flex items-center gap-2 font-bold">2. Pengiriman <SimBadge>Tarif simulasi</SimBadge></h2>
            <div className="space-y-3">{quotes.filter((x) => x.available || x.method.id === 'sameday' || district?.zone === 'luar' || !district).map((x) => {
              const free = x.method.id === 'meurasa-ba' && sub >= db.settings.freeShipMin
              return (
                <Opt key={x.method.id} on={q.method.id === x.method.id} disabled={!x.available} onClick={() => setMethodId(x.method.id)}>
                  <span className="flex flex-wrap justify-between gap-2"><b>{x.method.name}</b>
                    <span className="tabular-nums">{!x.available ? <span className="text-muted">Tidak tersedia</span> : x.method.id === 'ambil' ? 'Gratis' : free ? <><span className="mr-1 text-muted line-through">{rp(x.price)}</span>Gratis</> : rp(x.price)}</span></span>
                  <span className="block text-muted">{x.method.id === 'ambil' ? `${x.method.eta} · ${db.shops[0].address}` : `Estimasi tarif ${rp(x.method.min)}–${rp(x.method.max)} · ${x.method.eta}`}</span>
                  {!x.available && x.reason && <span className="mt-1 block text-xs text-danger">{x.reason}</span>}
                  {x.method.id === 'sameday' && <span className="mt-1 block text-xs text-muted">Wilayah layanan: {samedayDistricts.join(', ')}. Bergantung pada cakupan wilayah, waktu pemesanan (sebelum {cfg.sameDayCutoff}.00 WIB), dan ketersediaan kurir.</span>}
                </Opt>
              )
            })}</div>
            {q.method.id !== 'ambil' && (
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl bg-cream-deep/60 px-4 py-3 text-xs text-muted sm:grid-cols-4">
                <span>Jarak ±<b className="text-ink">{q.distanceKm.toFixed(1)} km</b></span><span>Berat aktual <b className="text-ink">{q.actualKg.toFixed(2)} kg</b></span>
                <span>Volumetrik <b className="text-ink">{q.volumetricKg.toFixed(2)} kg</b></span><span>Dikenakan <b className="text-ink">{q.chargeKg} kg · {q.packages} paket</b></span>
                <span className="col-span-full mt-1">Simulasi: jarak dari toko ke titik tengah kecamatan, berat dikenakan = maks(aktual, P×L×T÷{cfg.volumetricDivisor}). Bukan tarif resmi; tidak ada kurir yang dipesan.</span>
              </div>
            )}
          </section>
          <section><h2 className="mb-3 font-bold">3. Metode pembayaran</h2>
            <div className="space-y-4">
              {(['va', 'qr', 'store'] as const).map((g) => {
                const list = channels.filter((c) => c.group === g)
                if (!list.length) return null
                return (
                  <div key={g}>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{PAYMENT_GROUP_LABEL[g]}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {list.map((c) => (
                        <Opt key={c.id} on={pay === c.id} onClick={() => setPay(c.id)}>
                          <span className="flex items-center gap-3"><BrandChip short={c.short} color={CHANNEL_COLOR[c.id] ?? '#3e6b4f'} /><b>{c.label}</b></span>
                        </Opt>
                      ))}
                    </div>
                  </div>
                )
              })}
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Tunai</p>
                <Opt on={pay === COD_ID} onClick={() => setPay(COD_ID)}><b>{meta.payment.codLabel}</b><span className="block text-muted">Bayar tunai saat paket diterima</span></Opt>
              </div>
            </div>
            {!meta.payment.configured && <p role="alert" className="mt-3 rounded-xl bg-orange-soft px-3 py-2 text-xs text-orange-deep">Pembayaran online belum dikonfigurasi di server. Hanya "Bayar di Tempat" yang dapat dipakai sampai kunci Midtrans diisi.</p>}
            <p className="mt-3 text-xs text-muted">Nomor virtual account atau kode bayar ditampilkan setelah pesanan dibuat dan berlaku {meta.payment.expiryHours} jam. Logo ditampilkan sebagai placeholder inisial, bukan logo resmi.</p>
          </section>
          <section><h2 className="mb-3 font-bold">4. Voucher</h2>
            <Card className="p-5">
              <div className="flex gap-2">
                <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Masukkan kode voucher" disabled={!!applied} onKeyDown={(e) => e.key === 'Enter' && applyVoucher()} />
                {applied ? <Button variant="danger" onClick={() => { setApplied(null); setCode(''); setVErr('') }}>Hapus Voucher</Button> : <Button onClick={applyVoucher}>Terapkan</Button>}
              </div>
              {vErr && <p className="mt-2 text-sm text-danger">{vErr}</p>}
              {applied && vc && (vc.ok ? <p className="mt-2 text-sm text-sage"><Check className="mr-1 inline size-4" />Voucher {applied} diterapkan: hemat {rp(vc.discount)}.</p> : <p className="mt-2 text-sm text-danger">Voucher {applied} tidak lagi berlaku: {vc.reason}</p>)}
              <details className="mt-3 text-xs text-muted"><summary className="cursor-pointer font-semibold text-ink">Syarat & ketentuan voucher</summary>
                <ul className="mt-2 list-disc space-y-1 pl-4"><li>Satu voucher per pesanan; diskon dihitung dari subtotal produk terpilih (tidak termasuk ongkir).</li><li>Diskon tidak melebihi subtotal; voucher persentase memiliki batas maksimal diskon.</li><li>Voucher harus aktif, dalam masa berlaku, dan kuota belum habis.</li></ul>
                {!!activeVouchers.length && <p className="mt-2">Voucher aktif: {activeVouchers.map((v) => <span key={v.id} className="mr-2 inline-block"><b className="text-ink">{v.code}</b> ({v.desc})</span>)}</p>}
              </details>
            </Card>
          </section>
          <section><h2 className="mb-3 font-bold">5. Pesanan ({lines.length} produk)</h2>
            <Card className="divide-y divide-line">{lines.map(({ p, qty }) => <div key={p.id} className="flex items-center gap-3 p-3"><ProductImage p={p} className="size-14 rounded-lg" /><span className="flex-1 text-sm">{p.name} <span className="text-muted">× {qty}</span></span><span className="text-sm font-semibold tabular-nums">{rp(p.price * qty)}</span></div>)}</Card>
            {db.cart.length > lines.length && <p className="mt-2 text-xs text-muted">{db.cart.length - lines.length} produk lain tetap di keranjang karena tidak dipilih.</p>}
          </section>
        </div>
        <Card className="h-fit p-6 lg:sticky lg:top-24">
          <p className="font-bold">Ringkasan pembayaran</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal produk ({lines.reduce((a, l) => a + l.qty, 0)} barang)</dt><dd className="tabular-nums">{rp(sub)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Diskon voucher{discount ? ` (${applied})` : ''}</dt><dd className="tabular-nums text-sage">{discount ? `−${rp(discount)}` : rp(0)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Biaya pengiriman</dt><dd className="tabular-nums">{ship === 0 ? (freeShip ? 'Gratis (promo)' : 'Gratis') : rp(ship)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Biaya lain</dt><dd className="tabular-nums">{rp(otherFees)}</dd></div>
          </dl>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-lg font-extrabold"><span>Total bayar</span><span className="tabular-nums">{rp(total)}</span></div>
          <p className="mt-1 text-[11px] text-muted">Total = subtotal − diskon + ongkir + biaya lain.</p>
          <div className="mt-4 space-y-2 rounded-xl bg-cream p-3 text-xs">
            <p><span className="text-muted">Pengiriman:</span> <b>{q.method.name}</b></p>
            <p><span className="text-muted">Pembayaran:</span> <b>{payLabel || 'Pilih metode pembayaran'}</b></p>
            <p><span className="text-muted">Alamat:</span> {address ? `${address.recipient}, ${address.street}, ${address.district}, ${address.city}` : '—'}</p>
          </div>
          <Button size="lg" className="mt-5 w-full" loading={loading} onClick={submit}>{loading ? 'Membuat pesanan…' : 'Buat pesanan'}</Button>
          {err && <p className="mt-2 text-sm text-danger">{err}</p>}
        </Card>
      </div>
      <AddressModal open={addOpen} onClose={() => setAddOpen(false)} />
    </Wrap>
  )
}

export default Checkout
