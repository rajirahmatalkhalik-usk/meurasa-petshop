/**
 * Notifikasi — URL: #/notifikasi
 */

import { Bell } from 'lucide-react'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { Button, Card, Empty } from '@/components/ui'
import { NOTIF_LABEL } from '@/constants'
import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Notifications() {
  const { db, user, markNotifsRead } = useStore()
  const list = db.notifs.filter((n) => n.userId === user!.id)
  return (
    <Wrap className="fade-in max-w-3xl py-8">
      <Crumb items={[['Beranda', '/'], ['Notifikasi']]} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold">Notifikasi</h1>
        <div className="flex gap-2">{user!.role === 'pembeli' && <Button size="sm" variant="outline" onClick={() => go('/akun?tab=notifikasi')}>Pengaturan</Button>}<Button size="sm" variant="ghost" disabled={!list.some((n) => !n.read)} onClick={markNotifsRead}>Tandai semua dibaca</Button></div></div>
      <p className="mb-4 text-xs text-muted">Notifikasi hanya ditampilkan di aplikasi ini. Tidak ada email atau WhatsApp yang dikirim.</p>
      {!list.length ? <Empty title="Belum ada notifikasi" text="Pembaruan pesanan, pembayaran, dan balasan akan muncul di sini." /> : (
        <Card className="divide-y divide-line">
          {list.map((n) => (
            <button key={n.id} onClick={() => n.link && go(n.link)} className={cx('flex w-full gap-3 p-4 text-left text-sm hover:bg-cream/60', !n.read && 'bg-orange-soft/30')}>
              <Bell className={cx('mt-0.5 size-4 shrink-0', n.read ? 'text-muted' : 'text-orange-deep')} />
              <span className="flex-1"><span className={cx(!n.read && 'font-semibold')}>{n.text}</span><span className="block text-xs text-muted">{NOTIF_LABEL[n.type][0]} · {tgl(n.at, true)}</span></span>
            </button>
          ))}
        </Card>
      )}
    </Wrap>
  )
}

export default Notifications
