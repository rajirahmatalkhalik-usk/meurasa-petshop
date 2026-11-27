import { useState } from 'react'
import { KeyRound, Mail } from 'lucide-react'
import { Badge, Button, Checkbox, Field, Input, Modal, Select } from '@/components/ui'
import { STAFF_ROLE_LABEL } from '@/constants'
import { rp, tgl } from '@/lib/format'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { useStore } from '@/store'
import { type AccountRequest } from '@/types'

const FEE_LABEL: Record<AccountRequest['feeStatus'], string> = { belum_dibayar: 'Belum dibayar', dibayar: 'Dibayar', dibebaskan: 'Dibebaskan', dibatalkan: 'Dibatalkan' }

export function UserDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { db, adminChangeEmail, adminResetPassword, setFeeStatus, setUserStatus, isOwner, orderTotal } = useStore()
  const u = db.users.find((x) => x.id === id)
  const [act, setAct] = useState<'email' | 'password' | null>(null)
  const [email, setEmail] = useState('')
  const [basis, setBasis] = useState<AccountRequest['basis']>('permintaan')
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  if (!u) return null
  const fee = basis === 'keamanan' ? 0 : act === 'email' ? db.settings.serviceFee.email : db.settings.serviceFee.password
  const shop = db.shops.find((s) => s.id === u.shopId)
  const reqs = db.accountRequests.filter((r) => r.userId === id)
  const logs = db.logs.filter((l) => l.ref === `user:${id}`)
  const orders = db.orders.filter((o) => o.userId === id)
  const startAct = (a: 'email' | 'password') => { setAct(a); setEmail(''); setBasis('permintaan'); setAgree(false); setErr(null) }
  const confirm = async () => {
    setErr(null)
    if (fee > 0 && !agree) return setErr('Pengguna harus menyetujui biaya layanan sebelum proses dilanjutkan.')
    if (act === 'email') { const r = await adminChangeEmail(id, email.trim(), basis); if (r) return setErr(r) }
    else if (!(await adminResetPassword(id, basis))) return
    setAct(null)
  }
  return (
    <Modal wide open onClose={onClose} title="Detail pengguna">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-14 place-items-center rounded-full bg-sage text-xl font-extrabold text-cream">{u.name[0]}</span>
          <div className="flex-1"><p className="text-lg font-bold">{u.name}</p><p className="text-sm text-muted">{u.email} · {u.phone}</p>
            <p className="mt-1 flex flex-wrap gap-1.5"><Badge tone="muted">{u.role}</Badge>{u.staffRole && <Badge tone="ink">{STAFF_ROLE_LABEL[u.staffRole]}</Badge>}<Badge tone={u.status === 'aktif' ? 'sage' : 'danger'}>{u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</Badge>{u.resetPending && <Badge tone="orange">Reset sandi tertunda</Badge>}</p></div>
          {u.role !== 'admin' && <Button size="sm" variant={u.status === 'aktif' ? 'danger' : 'outline'} onClick={() => setUserStatus(u.id, u.status === 'aktif' ? 'nonaktif' : 'aktif')}>{u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</Button>}
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-white p-3"><p className="text-xs text-muted">Bergabung</p><b>{tgl(u.joined)}</b></div>
          <div className="rounded-xl bg-white p-3"><p className="text-xs text-muted">{u.role === 'penjual' ? 'Toko terhubung' : 'Pesanan'}</p><b>{u.role === 'penjual' ? `${shop?.name ?? '—'}${isOwner(u.id) ? ' (pemilik)' : ''}` : `${orders.length} · ${rp(orders.filter((o) => o.status !== 'dibatalkan').reduce((a, o) => a + orderTotal(o), 0))}`}</b></div>
          <div className="rounded-xl bg-white p-3"><p className="text-xs text-muted">Kata sandi</p><b>Tersembunyi</b><p className="text-[11px] text-muted">Admin tidak dapat melihat kata sandi.</p></div>
        </div>
        {u.role !== 'admin' && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => startAct('email')}><Mail className="size-3.5" />Ubah email</Button><Button size="sm" variant="outline" onClick={() => startAct('password')}><KeyRound className="size-3.5" />Mulai reset kata sandi</Button></div>}
        {act && (
          <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <p className="font-bold">{act === 'email' ? 'Ubah email akun' : 'Reset kata sandi'}</p>
            {act === 'email' && <Field label="Email baru"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" /></Field>}
            {act === 'password' && <p className="text-xs text-muted">Sistem membuat tautan reset sekali pakai (simulasi — tidak ada email terkirim). Admin tidak melihat atau menetapkan kata sandi; pengguna membuat kata sandi baru sendiri.</p>}
            <Field label="Dasar tindakan"><Select value={basis} onChange={(e) => { setBasis(e.target.value as AccountRequest['basis']); setAgree(false) }}>
              <option value="permintaan">Permintaan layanan dari pengguna</option><option value="keamanan">Pemulihan keamanan / akun disusupi (tanpa biaya)</option></Select></Field>
            <div className="rounded-xl bg-cream p-3 text-sm">
              <p className="flex justify-between"><span>Biaya layanan administrasi</span><b className="tabular-nums">{fee ? rp(fee) : 'Rp0 (dibebaskan)'}</b></p>
              <p className="mt-1 text-xs text-muted">{fee ? 'Layanan berbayar atas permintaan pengguna untuk verifikasi manual identitas. Pengguna harus menyetujui sebelum diproses.' : 'Pemulihan keamanan tidak dikenai biaya agar tidak menghalangi pengamanan akun.'}</p>
              {fee > 0 && <div className="mt-2"><Checkbox on={agree} onChange={() => setAgree(!agree)} label="Pengguna telah menyetujui biaya ini (simulasi persetujuan)" /></div>}
            </div>
            <Err e={err} />
            <div className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => setAct(null)}>Batal</Button><Button size="sm" onClick={confirm}>Konfirmasi</Button></div>
          </div>
        )}
        <div><p className="mb-2 text-sm font-bold">Riwayat layanan akun & biaya</p>
          {!reqs.length ? <p className="text-sm text-muted">Belum ada.</p> : <div className="divide-y divide-line rounded-xl border border-line bg-white">{reqs.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-2 p-3 text-sm"><span className="flex-1"><b>{r.type === 'email' ? 'Ubah email' : 'Reset kata sandi'}</b> · {r.detail}<span className="block text-xs text-muted">{tgl(r.at, true)} · {r.basis === 'keamanan' ? 'Pemulihan keamanan' : 'Permintaan pengguna'} · {rp(r.fee)}</span></span>
              <Badge tone={r.feeStatus === 'dibayar' ? 'sage' : r.feeStatus === 'belum_dibayar' ? 'orange' : 'muted'}>{FEE_LABEL[r.feeStatus]}</Badge>
              {r.feeStatus === 'belum_dibayar' && <><Button size="sm" variant="outline" onClick={() => setFeeStatus(r.id, 'dibayar')}>Tandai dibayar (simulasi)</Button><Button size="sm" variant="ghost" onClick={() => setFeeStatus(r.id, 'dibebaskan')}>Bebaskan</Button><Button size="sm" variant="ghost" onClick={() => setFeeStatus(r.id, 'dibatalkan')}>Batalkan</Button></>}
            </div>))}</div>}
        </div>
        <div><p className="mb-2 text-sm font-bold">Riwayat tindakan administrasi</p>
          {!logs.length ? <p className="text-sm text-muted">Belum ada catatan.</p> : <ol className="space-y-2">{logs.map((l) => <li key={l.id} className="text-sm"><b>{l.actor}</b> <span className="text-ink/75">{l.action}</span><span className="block text-xs text-muted">{tgl(l.at, true)}</span></li>)}</ol>}
        </div>
      </div>
    </Modal>
  )
}

export default UserDetail
