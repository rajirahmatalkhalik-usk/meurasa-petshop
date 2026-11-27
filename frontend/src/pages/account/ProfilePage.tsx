/**
 * Akun pembeli (profil, alamat, sandi, notifikasi, ulasan) — URL: #/akun
 */

import { useState } from 'react'
import { AddressModal } from './AddressModal'
import { Crumb, Wrap } from '@/components/layout/PageWrap'
import { Badge, Button, Card, Modal } from '@/components/ui'
import { cx } from '@/lib/cx'
import { tgl } from '@/lib/format'
import { MyReviews } from '@/pages/account/panels/MyReviews'
import { NotifPanel } from '@/pages/account/panels/NotifPanel'
import { PasswordPanel } from '@/pages/account/panels/PasswordPanel'
import { ProfilePanel } from '@/pages/account/panels/ProfilePanel'
import { go } from '@/router/navigation'
import { useStore } from '@/store'
import { type Address } from '@/types'

const PROFILE_TABS: [string, string][] = [['profil', 'Profil'], ['alamat', 'Alamat'], ['keamanan', 'Kata sandi'], ['notifikasi', 'Notifikasi'], ['ulasan', 'Ulasan saya']]

export function Profile({ tab }: { tab: string }) {
  const { db, user, deleteAddress, saveAddress } = useStore()
  const [modal, setModal] = useState<{ open: boolean; edit?: Address }>({ open: false })
  const [delA, setDelA] = useState<Address | null>(null)
  const mine = db.addresses.filter((a) => a.userId === user!.id)
  const orders = db.orders.filter((o) => o.userId === user!.id)
  const t = PROFILE_TABS.some(([k]) => k === tab) ? tab : 'profil'
  return (
    <Wrap className="fade-in py-8">
      <Crumb items={[['Beranda', '/'], ['Akun saya']]} />
      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <Card className="h-fit p-6 text-center">
            {user!.avatar ? <img src={user!.avatar} alt="Foto profil" className="mx-auto size-20 rounded-full object-cover" /> : <span className="mx-auto grid size-20 place-items-center rounded-full bg-sage text-3xl font-extrabold text-cream">{user!.name[0]}</span>}
            <p className="mt-4 text-lg font-bold">{user!.name}</p><p className="text-sm text-muted">{user!.email}</p>
            <p className="mt-1 text-xs text-muted">Bergabung {tgl(user!.joined)}</p>
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-line pt-5 text-sm">
              <button onClick={() => go('/pesanan')}><b className="block text-lg">{orders.length}</b><span className="text-muted">Pesanan</span></button>
              <button onClick={() => go('/wishlist')}><b className="block text-lg">{db.wishlist.length}</b><span className="text-muted">Wishlist</span></button>
              <button onClick={() => go('/akun?tab=ulasan')}><b className="block text-lg">{db.reviews.filter((r) => r.userId === user!.id).length}</b><span className="text-muted">Ulasan</span></button>
            </div>
          </Card>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 lg:flex-col">
            {PROFILE_TABS.map(([k, l]) => <button key={k} onClick={() => go(k === 'profil' ? '/akun' : `/akun?tab=${k}`)} className={cx('shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-semibold', t === k ? 'bg-sage text-cream' : 'text-ink/75 hover:bg-cream')}>{l}</button>)}
            <button onClick={() => go('/bantuan')} className="shrink-0 rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-ink/75 hover:bg-cream">Pesan bantuan</button>
          </nav>
        </div>
        <div className="min-w-0 space-y-6">
          {user!.resetPending && <p className="rounded-xl bg-orange-soft px-4 py-3 text-sm">Admin telah memulai reset kata sandi akun Anda. Silakan buat kata sandi baru di tab <button className="font-semibold underline" onClick={() => go('/akun?tab=keamanan')}>Kata sandi</button>.</p>}
          {t === 'profil' && <ProfilePanel />}
          {t === 'keamanan' && <PasswordPanel />}
          {t === 'notifikasi' && <NotifPanel />}
          {t === 'ulasan' && <MyReviews />}
          {t === 'alamat' && <Card className="p-6">
            <div className="mb-4 flex items-center justify-between"><p className="font-bold">Alamat tersimpan</p><Button size="sm" variant="outline" onClick={() => setModal({ open: true })}>+ Tambah</Button></div>
            {!mine.length ? <p className="text-sm text-muted">Belum ada alamat.</p> : <div className="grid gap-3 md:grid-cols-2">
              {mine.map((a) => (
                <div key={a.id} className="rounded-xl border border-line p-4 text-sm">
                  <p className="flex items-center gap-2 font-bold">{a.label}{a.primary && <Badge>Utama</Badge>}</p>
                  <p className="mt-1 text-muted">{a.recipient} · {a.phone}<br />{a.street}, {a.district}, {a.city} {a.postal}</p>
                  <div className="mt-3 flex gap-3 text-xs font-semibold">
                    <button className="text-sage" onClick={() => setModal({ open: true, edit: a })}>Ubah</button>
                    {!a.primary && <button className="text-sage" onClick={() => saveAddress({ ...a, primary: true })}>Jadikan utama</button>}
                    <button className="text-danger" onClick={() => setDelA(a)}>Hapus</button>
                  </div>
                </div>
              ))}
            </div>}
            <p className="mt-4 text-xs text-muted">Kecamatan menentukan ketersediaan kurir dan estimasi ongkir (simulasi).</p>
          </Card>}
        </div>
      </div>
      {modal.open && <AddressModal open onClose={() => setModal({ open: false })} edit={modal.edit} />}
      <Modal open={!!delA} onClose={() => setDelA(null)} title="Hapus alamat?"><p className="text-sm text-muted">Alamat “{delA?.label}” akan dihapus.</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setDelA(null)}>Batal</Button><Button variant="danger" onClick={() => { deleteAddress(delA!.id); setDelA(null) }}>Hapus</Button></div></Modal>
    </Wrap>
  )
}

export default Profile
