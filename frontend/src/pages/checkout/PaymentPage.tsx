/**
 * Pembayaran dengan tampilan sendiri (Midtrans Core API) — URL: #/bayar/:id
 * Menampilkan nomor VA / kode gerai, batas waktu, dan memeriksa status ke server.
 * Status akhir ditentukan Midtrans lewat webhook/Status API, bukan tombol di browser.
 */

import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Clock, Copy, ExternalLink, ShieldCheck } from 'lucide-react'
import { Wrap } from '@/components/layout/PageWrap'
import { Badge, BrandChip, Button, Card, Empty, SimBadge } from '@/components/ui'
import { CHANNEL_COLOR, PAYMENT_GROUP_LABEL } from '@/constants'
import { rp } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import type { PaymentInfo } from '@/types'

/** Sisa waktu "23 j 59 m 10 d". */
function remaining(iso: string, now: number): string {
  const s = Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000))
  if (!Number.isFinite(s)) return ''
  return `${Math.floor(s / 3600)} j ${Math.floor((s % 3600) / 60)} m ${s % 60} d`
}

export function Payment({ id }: { id: string }) {
  const { db, meta, orderTotal, simulatePay, createPayment, syncPayment, toast } = useStore()
  const o = db.orders.find((x) => x.id === id)
  const live = meta.payment.driver === 'midtrans'
  const [info, setInfo] = useState<PaymentInfo | null>(o?.paymentInfo ?? null)
  const [busy, setBusy] = useState(false)       // membuat tagihan / simulasi
  const [checking, setChecking] = useState(false)
  const [err, setErr] = useState('')
  const [now, setNow] = useState(Date.now())
  const [switching, setSwitching] = useState(false)
  const started = useRef(false)

  const waiting = o?.status === 'menunggu_pembayaran'
  const channelId = o?.paymentChannel

  /** Membuat (atau mengambil ulang) tagihan; `channel` mengganti kanal. */
  const charge = async (channel?: string) => {
    if (!o) return
    setBusy(true); setErr('')
    const r = await createPayment(o.id, channel)
    setBusy(false)
    if ('error' in r) return setErr(r.error)
    setInfo(r); setSwitching(false)
  }

  const verify = async (quiet: boolean) => {
    if (!o) return
    setChecking(true); if (!quiet) setErr('')
    const r = await syncPayment(o.id)
    setChecking(false)
    if ('error' in r) { if (!quiet) setErr(r.error); return }
    if (r.status !== 'menunggu_pembayaran') return go(`/pesanan/${o.id}/sukses`)
    if (!quiet) setErr(r.midtransStatus ? `Midtrans melaporkan status "${r.midtransStatus}". Pesanan diperbarui otomatis begitu pembayaran dikonfirmasi.` : 'Pembayaran belum terdeteksi. Coba lagi beberapa saat setelah membayar.')
  }

  useEffect(() => {
    if (live && waiting && !started.current) { started.current = true; void charge() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, waiting])

  useEffect(() => {
    if (!live || !waiting) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    const p = setInterval(() => { void verify(true) }, 20000)   // pantau status tiap 20 detik
    return () => { clearInterval(t); clearInterval(p) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, waiting, o?.id])

  if (!o) return <Wrap className="py-20"><Empty title="Pesanan tidak ditemukan" text="" /></Wrap>
  if (!waiting) { go(`/pesanan/${o.id}/sukses`); return null }

  const copy = (v: string) => { void navigator.clipboard?.writeText(v); toast('Disalin') }
  const header = (
    <>
      <Badge tone="orange"><Clock className="size-3" /> Selesaikan dalam {meta.payment.expiryHours} jam</Badge>
      <p className="mt-5 text-sm text-muted">Total pembayaran</p>
      <p className="text-4xl font-extrabold tabular-nums">{rp(orderTotal(o))}</p>
      <p className="mt-1 text-xs text-muted">Pesanan {o.id}</p>
    </>
  )

  if (live) {
    const ch = meta.payment.channels.find((c) => c.id === (info?.channel ?? channelId))
    const color = CHANNEL_COLOR[ch?.id ?? ''] ?? '#3e6b4f'
    return (
      <Wrap className="fade-in max-w-xl py-10">
        <Card className="p-7 text-center">
          {header}
          <div className="my-6 rounded-2xl bg-cream p-6">
            {!info && busy && <p className="text-sm text-muted">Membuat tagihan…</p>}
            {info && (
              <>
                <BrandChip short={info.short ?? ch?.short ?? '?'} color={color} className="h-9 min-w-16 text-sm" />
                <p className="mt-2 text-sm font-semibold">{info.label}</p>
                {info.kind === 'va' && (
                  <>
                    <p className="mt-3 text-sm text-muted">Nomor virtual account</p>
                    <button onClick={() => copy(info.vaNumber ?? '')} className="mt-1 inline-flex items-center gap-2 text-2xl font-extrabold tracking-wider tabular-nums hover:text-sage">{info.vaNumber}<Copy className="size-4" /></button>
                    <ol className="mx-auto mt-4 max-w-xs list-decimal space-y-1 pl-5 text-left text-xs text-muted"><li>Buka aplikasi atau ATM {info.short ?? 'bank'} dan pilih transfer virtual account.</li><li>Masukkan nomor di atas.</li><li>Pastikan nominal sama persis dengan total pembayaran, lalu konfirmasi.</li></ol>
                  </>
                )}
                {info.kind === 'qr' && (
                  <>
                    {info.qrUrl
                      ? <img src={info.qrUrl} alt="Kode QRIS" className="mx-auto mt-3 size-52 rounded-xl border border-line bg-white p-2" />
                      : <p className="mt-3 break-all rounded-xl bg-white p-3 text-xs text-muted">{info.qrString}</p>}
                    <ol className="mx-auto mt-4 max-w-xs list-decimal space-y-1 pl-5 text-left text-xs text-muted"><li>Buka aplikasi bank atau e-wallet yang mendukung QRIS.</li><li>Pindai kode QR di atas dan periksa nominalnya.</li><li>Konfirmasi pembayaran di aplikasi.</li></ol>
                    {info.qrString && <button onClick={() => copy(info.qrString ?? '')} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold hover:text-sage"><Copy className="size-3.5" />Salin data QR</button>}
                  </>
                )}
                {info.kind === 'store' && (
                  <>
                    <p className="mt-3 text-sm text-muted">Kode pembayaran</p>
                    <button onClick={() => copy(info.paymentCode ?? '')} className="mt-1 inline-flex items-center gap-2 text-2xl font-extrabold tracking-wider tabular-nums hover:text-sage">{info.paymentCode}<Copy className="size-4" /></button>
                    <ol className="mx-auto mt-4 max-w-xs list-decimal space-y-1 pl-5 text-left text-xs text-muted"><li>Datang ke kasir {info.label} terdekat.</li><li>Sebutkan bahwa Anda ingin membayar lewat Midtrans dan tunjukkan kode di atas.</li><li>Bayar sesuai nominal dan simpan struknya.</li></ol>
                  </>
                )}
                {info.kind === 'redirect' && (
                  <>
                    <p className="mt-3 text-xs text-muted">Kanal ini membuka halaman pembayaran Midtrans khusus {info.label}.</p>
                    <a href={info.redirectUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sage px-4 py-2.5 text-sm font-bold text-white hover:opacity-90">Lanjut bayar dengan {info.label}<ExternalLink className="size-4" /></a>
                  </>
                )}
                <p className="mt-4 text-xs text-muted">Batas bayar: <b className="tabular-nums">{remaining(info.expiresAt, now)}</b></p>
              </>
            )}
          </div>
          {err && <p role="alert" className="mb-4 flex items-start justify-center gap-2 rounded-xl bg-danger/10 px-3 py-2.5 text-left text-sm text-danger"><AlertCircle className="mt-0.5 size-4 shrink-0" />{err}</p>}
          {!info && !busy && <Button className="mb-2 w-full" onClick={() => charge()}>Coba buat tagihan lagi</Button>}
          <Button size="lg" className="w-full" loading={checking} onClick={() => verify(false)}>Saya sudah membayar — periksa status</Button>
          <Button variant="outline" className="mt-2 w-full" onClick={() => setSwitching((v) => !v)}>Ganti metode pembayaran</Button>
          {switching && (
            <div className="mt-3 space-y-3 text-left">
              {(['va', 'qr', 'store'] as const).map((g) => (
                <div key={g}>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">{PAYMENT_GROUP_LABEL[g]}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {meta.payment.channels.filter((c) => c.group === g && c.id !== info?.channel).map((c) => (
                      <button key={c.id} disabled={busy} onClick={() => charge(c.id)} className="flex items-center gap-2 rounded-xl border border-line bg-white p-3 text-sm font-semibold hover:border-sage disabled:opacity-60"><BrandChip short={c.short} color={CHANNEL_COLOR[c.id] ?? '#3e6b4f'} />{c.label}</button>
                    ))}
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted">Tagihan sebelumnya dibatalkan; batas waktu pembayaran dihitung ulang dari tagihan baru.</p>
            </div>
          )}
          <Button variant="ghost" className="mt-2 w-full" onClick={() => go(`/pesanan/${o.id}`)}>Bayar nanti</Button>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted"><ShieldCheck className="size-4 text-sage" />Pembayaran diproses aman oleh Midtrans.</p>
        </Card>
      </Wrap>
    )
  }

  // Driver simulasi (hanya pengembangan): tidak ada dana sungguhan.
  return (
    <Wrap className="fade-in max-w-xl py-10">
      <Card className="p-7 text-center">
        {header}
        <p className="mt-3 text-sm">Metode: <b>{o.payment}</b> <SimBadge>Simulasi</SimBadge></p>
        {err && <p role="alert" className="mt-4 text-sm text-danger">{err}</p>}
        <Button size="lg" className="mt-6 w-full" loading={busy} onClick={async () => { setBusy(true); const ok = await simulatePay(o.id); setBusy(false); if (ok) go(`/pesanan/${o.id}/sukses`) }}>
          {busy ? 'Memverifikasi simulasi…' : 'Simulasikan pembayaran berhasil'}
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => go(`/pesanan/${o.id}`)}>Bayar nanti</Button>
        <p className="mt-4 text-xs leading-relaxed text-muted">Mode simulasi untuk pengembangan. Tidak memindahkan dana apa pun.</p>
      </Card>
    </Wrap>
  )
}

export default Payment
