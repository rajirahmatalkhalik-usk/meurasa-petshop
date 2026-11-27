import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button, Card, Empty, Field, Modal, Table, Td, Textarea } from '@/components/ui'
import { tgl } from '@/lib/format'
import { slugify } from '@/lib/text'
import { Err } from '@/pages/dashboard/components/FormHelpers'
import { ReqBadge } from '@/pages/dashboard/components/RequestBadge'
import { useStore } from '@/store'
import { type AnimalRequest, type CatRequest, type RequestStatus } from '@/types'

export function RequestsAdmin({ kind }: { kind: 'kategori' | 'hewan' }) {
  const { db, reviewCatRequest, reviewAnimalRequest, animalName } = useStore()
  const [open, setOpen] = useState<number | null>(null)
  const [action, setAction] = useState<RequestStatus | null>(null)
  const [note, setNote] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const list: (CatRequest | AnimalRequest)[] = kind === 'kategori' ? db.catRequests : db.animalRequests
  const r = list.find((x) => x.id === open)
  const pending = list.filter((x) => x.status === 'menunggu' || x.status === 'ditinjau').length
  const seller = (id: number) => db.users.find((u) => u.id === id)?.name
  const decide = async () => {
    setErr(null)
    if (action === 'ditolak' && note.trim().length < 5) return setErr('Alasan penolakan wajib diisi (min. 5 karakter).')
    const res = await (kind === 'kategori' ? reviewCatRequest : reviewAnimalRequest)(r!.id, action!, note.trim() || undefined)
    if (res) return setErr(res)
    setAction(null); setNote('')
  }
  return (
    <Card>
      <p className="border-b border-line p-4 font-bold">{kind === 'kategori' ? 'Permintaan Kategori Produk' : 'Permintaan Jenis Hewan'} <span className="font-normal text-muted">({pending} perlu ditinjau)</span></p>
      {!list.length ? <div className="p-6"><Empty title="Belum ada permintaan" text="" /></div> : (
        <Table head={kind === 'kategori' ? ['Kategori', 'Penjual', 'Hewan', 'Tanggal', 'Status', ''] : ['Jenis hewan', 'Penjual', 'Nama lain', 'Tanggal', 'Status', '']}>
          {list.map((x) => (
            <tr key={x.id} className="hover:bg-cream/60"><Td className="font-semibold">{x.name}</Td><Td className="text-muted">{seller(x.sellerId)}</Td>
              <Td className="text-muted">{'animal' in x ? (x.animal === 'semua' ? 'Semua hewan' : animalName(x.animal)) : x.altNames ?? '—'}</Td>
              <Td className="whitespace-nowrap text-muted">{tgl(x.createdAt)}</Td><Td><ReqBadge s={x.status} /></Td>
              <Td><Button size="sm" variant="outline" onClick={() => { setOpen(x.id); setAction(null); setNote(''); setErr(null) }}>Detail</Button></Td></tr>
          ))}
        </Table>
      )}
      <Modal wide open={!!r} onClose={() => setOpen(null)} title={kind === 'kategori' ? 'Detail permintaan kategori produk' : 'Detail permintaan jenis hewan'}>
        {r && <div className="space-y-4 text-sm">
          <div className="flex gap-4">
            {r.image && <img src={r.image} alt="Referensi" className="size-24 shrink-0 rounded-xl object-cover" />}
            <div><p className="text-lg font-bold">{r.name}</p><p className="text-xs text-muted">#{r.id} · slug <code className="rounded bg-cream-deep px-1">{slugify(r.name)}</code> · {seller(r.sellerId)} · {tgl(r.createdAt, true)}</p><div className="mt-1"><ReqBadge s={r.status} /></div></div>
          </div>
          <dl className="grid gap-2 rounded-xl bg-white p-4 sm:grid-cols-[150px_1fr]">
            {'animal' in r ? <><dt className="text-muted">Jenis hewan</dt><dd>{r.animal === 'semua' ? 'Semua hewan' : animalName(r.animal)}</dd></> : <><dt className="text-muted">Nama lain</dt><dd>{r.altNames ?? '—'}</dd></>}
            <dt className="text-muted">Deskripsi</dt><dd>{r.description || '—'}</dd>
            <dt className="text-muted">Alasan</dt><dd>{r.reason}</dd>
            <dt className="text-muted">Contoh produk</dt><dd>{r.examples}</dd>
            {r.adminNote && <><dt className="text-muted">Catatan admin</dt><dd>{r.adminNote}</dd></>}
          </dl>
          {(r.status === 'menunggu' || r.status === 'ditinjau') ? (
            !action ? <div className="flex flex-wrap justify-end gap-2">
              {r.status === 'menunggu' && <Button variant="ghost" onClick={() => setAction('ditinjau')}>Tandai ditinjau</Button>}
              <Button variant="danger" onClick={() => setAction('ditolak')}>Tolak</Button><Button onClick={() => setAction('disetujui')}><Check className="size-4" />Setujui</Button>
            </div> : <div className="space-y-3 rounded-xl border border-line bg-white p-4">
              <p className="font-semibold">{action === 'disetujui' ? (kind === 'kategori' ? 'Kategori akan aktif dan tersedia di formulir produk & katalog.' : 'Jenis hewan akan masuk daftar master dan tersedia di formulir produk & katalog.') : action === 'ditolak' ? 'Tidak ada data baru yang ditambahkan.' : 'Status menjadi Ditinjau.'}</p>
              <Field label={action === 'ditolak' ? 'Alasan penolakan *' : 'Catatan untuk penjual (opsional)'}><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
              <Err e={err} />
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => { setAction(null); setErr(null) }}>Batal</Button><Button variant={action === 'ditolak' ? 'danger' : 'primary'} onClick={decide}>Konfirmasi</Button></div>
            </div>
          ) : <p className="text-xs text-muted">Permintaan sudah diputuskan dan tidak dapat diubah.</p>}
        </div>}
      </Modal>
    </Card>
  )
}

export default RequestsAdmin
