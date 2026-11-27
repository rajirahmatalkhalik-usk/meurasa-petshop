import { useState } from 'react'
import { Send } from 'lucide-react'
import { Thread } from '@/components/help/Thread'
import { TicketBadge } from '@/components/help/TicketBadge'
import { Button, Card, Empty, Field, Select, Textarea } from '@/components/ui'
import { TICKET_CATS } from '@/constants'
import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'
import { SearchBox } from '@/pages/dashboard/components/FormHelpers'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type TicketStatus } from '@/types'

export function HelpInbox() {
  const { db, replyTicket, setTicketStatus } = useStore()
  const [st, setSt] = useState('semua'); const [cat, setCat] = useState('semua'); const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const list = db.tickets.filter((t) => (st === 'semua' || t.status === st) && (cat === 'semua' || t.category === cat) && (t.id + t.subject + t.name).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const t = db.tickets.find((x) => x.id === open)
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-line p-4">
          <SearchBox value={q} onChange={setQ} placeholder="Cari tiket, subjek, nama" />
          <Select className="h-10 w-36" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="semua">Semua status</option>{['baru', 'diproses', 'dijawab', 'selesai'].map((s) => <option key={s} value={s}>{s}</option>)}</Select>
          <Select className="h-10 w-44" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori"><option value="semua">Semua kategori</option>{TICKET_CATS.map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
        {!list.length ? <div className="p-6"><Empty title="Tidak ada pesan" text="Tidak ada pesan bantuan yang cocok." /></div> :
          <div className="divide-y divide-line">{list.map((x) => (
            <button key={x.id} onClick={() => { setOpen(x.id); setReply('') }} className={cx('block w-full p-4 text-left text-sm hover:bg-cream/60', open === x.id && 'bg-sage-soft/40')}>
              <span className="flex justify-between gap-2"><b className="line-clamp-1">{x.subject}</b><TicketBadge s={x.status} /></span>
              <span className="mt-1 block text-xs text-muted">{x.id} · {x.name} · {x.category}{x.orderId && ` · ${x.orderId}`}</span>
              <span className="block text-xs text-muted">Diterima {tgl(x.createdAt, true)} · diperbarui {tgl(x.updatedAt, true)}</span>
            </button>))}</div>}
      </Card>
      <Card className="h-fit p-5">
        {!t ? <Empty title="Pilih pesan" text="Buka pesan untuk melihat detail, membalas, dan mengubah status." /> : <div className="space-y-4">
          <div><p className="text-lg font-bold">{t.subject}</p><p className="text-xs text-muted">{t.id} · {t.category}</p></div>
          <dl className="grid grid-cols-2 gap-2 rounded-xl bg-cream p-3 text-sm"><dt className="text-muted">Pengirim</dt><dd>{t.name}{t.userId ? ' (akun terdaftar)' : ' (tamu)'}</dd><dt className="text-muted">Kontak</dt><dd className="break-all">{t.contact}</dd>
            <dt className="text-muted">No. pesanan</dt><dd>{t.orderId ? (db.orders.some((o) => o.id === t.orderId) ? <button className="font-semibold text-sage underline" onClick={() => go(`/admin/pesanan/${t.orderId}`)}>{t.orderId}</button> : `${t.orderId} (tidak ditemukan)`) : '—'}</dd>
            <dt className="text-muted">Diterima</dt><dd>{tgl(t.createdAt, true)}</dd><dt className="text-muted">Terakhir diperbarui</dt><dd>{tgl(t.updatedAt, true)}</dd></dl>
          <Field label="Status penanganan"><Select value={t.status} onChange={(e) => setTicketStatus(t.id, e.target.value as TicketStatus)}>{['baru', 'diproses', 'dijawab', 'selesai'].map((s) => <option key={s} value={s}>{s}</option>)}</Select></Field>
          <Thread t={t} />
          <form onSubmit={(e) => { e.preventDefault(); if (reply.trim().length < 5) return; replyTicket(t.id, reply.trim(), 'admin'); setReply('') }}>
            <Field label="Balas pesan" hint={t.userId ? 'Balasan tampil di halaman Bantuan milik pengguna & pusat notifikasi.' : 'Pengirim tamu: balasan tercatat di riwayat simulasi; tidak ada email yang dikirim.'}><Textarea value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
            <Button className="mt-2" size="sm" disabled={reply.trim().length < 5}><Send className="size-3.5" />Kirim balasan</Button>
          </form>
        </div>}
      </Card>
    </div>
  )
}

export default HelpInbox
