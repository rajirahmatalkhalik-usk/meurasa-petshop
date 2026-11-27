/**
 * Pusat bantuan & keluhan — URL: #/bantuan
 */

import { useState } from 'react'
import { Check, LifeBuoy, Send } from 'lucide-react'
import { Thread } from '@/components/help/Thread'
import { TicketBadge } from '@/components/help/TicketBadge'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { Button, Card, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { TICKET_CATS } from '@/constants'
import { tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Help({ category }: { category?: string }) {
  const { db, user, submitTicket, replyTicket } = useStore()
  const [f, setF] = useState({ name: user?.name ?? '', contact: user?.email ?? '', category: TICKET_CATS.includes(category ?? '') ? category! : '', orderId: '', subject: '', message: '' })
  const [err, setErr] = useState<Record<string, string>>({})
  const [sent, setSent] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const mine = user ? db.tickets.filter((t) => t.userId === user.id) : []
  const myOrders = user ? db.orders.filter((o) => o.userId === user.id) : []
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (f.name.trim().length < 3) er.name = 'Nama minimal 3 karakter.'
    if (!/^\S+@\S+\.\S+$/.test(f.contact) && !/^[\d\s+-]{9,16}$/.test(f.contact)) er.contact = 'Isi email atau nomor telepon yang valid.'
    if (!f.category) er.category = 'Pilih kategori pesan.'
    if (f.orderId && !/^MRS-\d{6}-\d{4}$/.test(f.orderId.trim())) er.orderId = 'Format nomor pesanan: MRS-YYMMDD-0000.'
    if (f.subject.trim().length < 5) er.subject = 'Subjek minimal 5 karakter.'
    if (f.message.trim().length < 15) er.message = 'Pesan minimal 15 karakter.'
    else if (f.message.length > 1000) er.message = 'Pesan maksimal 1.000 karakter.'
    setErr(er); if (Object.keys(er).length) return
    const r = await submitTicket({ ...f, orderId: f.orderId.trim() })
    if ('error' in r) return setErr({ message: r.error })
    setSent(r.id)
    setF({ ...f, category: '', orderId: '', subject: '', message: '' })
  }
  const t = db.tickets.find((x) => x.id === open)
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], ['Bantuan']]} />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-3xl font-extrabold">Tautan Bantuan</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">Sampaikan pertanyaan, keluhan, saran, atau laporan. Pesan masuk ke kotak Pesan Bantuan admin Meurasa. Prototipe: tidak ada email yang dikirim.</p>
          {sent ? (
            <Card className="mt-6 p-8 text-center">
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-sage text-cream"><Check className="size-7" /></div>
              <p className="mt-4 text-xl font-extrabold">Pesan diterima</p>
              <p className="mt-1 text-sm text-muted">Nomor tiket <b className="text-ink">{sent}</b> · status <b>Baru</b>. Admin akan meninjau pesan Anda di dashboard.</p>
              {!user && <p className="mt-2 text-xs text-muted">Simpan nomor tiket ini. Masuk ke akun agar dapat melihat balasan admin di halaman ini.</p>}
              <Button className="mt-5" variant="outline" onClick={() => setSent(null)}>Kirim pesan lain</Button>
            </Card>
          ) : (
            <Card className="mt-6 p-6">
              <form className="grid gap-4 md:grid-cols-2" onSubmit={submit} noValidate>
                <Field label="Nama pengirim *" error={err.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Email atau nomor telepon *" error={err.contact}><Input value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="nama@email.com" /></Field>
                <Field label="Kategori pesan *" error={err.category}><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Pilih kategori…</option>{TICKET_CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Nomor pesanan (opsional)" error={err.orderId}>
                  {myOrders.length ? <Select value={f.orderId} onChange={(e) => setF({ ...f, orderId: e.target.value })}><option value="">Tidak terkait pesanan</option>{myOrders.map((o) => <option key={o.id}>{o.id}</option>)}</Select>
                    : <Input value={f.orderId} onChange={(e) => setF({ ...f, orderId: e.target.value.toUpperCase() })} placeholder="MRS-260928-0142" />}
                </Field>
                <div className="md:col-span-2"><Field label="Subjek *" error={err.subject}><Input value={f.subject} maxLength={100} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field></div>
                <div className="md:col-span-2"><Field label="Isi pesan *" error={err.message} hint={`${f.message.length}/1.000 karakter`}><Textarea rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field></div>
                <Button className="w-fit"><Send className="size-4" />Kirim</Button>
              </form>
            </Card>
          )}
        </div>
        <div>
          <p className="mb-3 font-bold">Pesan bantuan saya</p>
          {!user ? <Card className="p-5 text-sm text-muted"><LifeBuoy className="mb-2 size-5 text-sage" /><button className="font-semibold text-sage underline" onClick={() => go('/masuk?lanjut=/bantuan')}>Masuk</button> untuk melihat riwayat pesan dan balasan admin.</Card>
            : !mine.length ? <Card className="p-5 text-sm text-muted">Belum ada pesan.</Card>
            : <div className="space-y-3">{mine.map((x) => <button key={x.id} onClick={() => setOpen(x.id)} className="block w-full rounded-2xl border border-line bg-white p-4 text-left text-sm hover:border-sage"><span className="flex justify-between gap-2"><b>{x.subject}</b><TicketBadge s={x.status} /></span><span className="mt-1 block text-xs text-muted">{x.id} · {x.category} · diperbarui {tgl(x.updatedAt, true)}</span></button>)}</div>}
        </div>
      </div>
      <Modal wide open={!!t} onClose={() => setOpen(null)} title={t ? `${t.id} · ${t.subject}` : ''}>
        {t && <>
          <p className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted"><TicketBadge s={t.status} />{t.category}{t.orderId && ` · ${t.orderId}`}</p>
          <Thread t={t} />
          {t.status !== 'selesai' && <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (reply.trim().length < 2) return; replyTicket(t.id, reply.trim(), 'pengguna'); setReply('') }}><Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Tulis tanggapan…" /><Button disabled={reply.trim().length < 2}>Kirim</Button></form>}
        </>}
      </Modal>
    </Wrap>
  )
}

export default Help
