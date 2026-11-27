import { useState } from 'react'
import { FolderPlus, PawPrint } from 'lucide-react'
import { AnimalRequestForm, CategoryRequestForm } from './RequestForms'
import { RequestHistory } from './RequestHistory'
import { Button, Card, Modal } from '@/components/ui'
import { useStore } from '@/store'

export function CategoryRequestSeller() {
  const { db, user, animalName } = useStore()
  const [open, setOpen] = useState<'kategori' | 'hewan' | null>(null)
  const cats = db.catRequests.filter((r) => r.sellerId === user!.id)
  const animals = db.animalRequests.filter((r) => r.sellerId === user!.id)
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5"><p className="flex items-center gap-2 font-bold"><FolderPlus className="size-4 text-sage" />Request Tambah Kategori Produk</p><p className="mt-1 text-sm text-muted">Ajukan kategori produk baru, mis. camilan atau perlengkapan perjalanan.</p><Button className="mt-4" onClick={() => setOpen('kategori')}>Ajukan kategori produk</Button></Card>
        <Card className="p-5"><p className="flex items-center gap-2 font-bold"><PawPrint className="size-4 text-sage" />Request Tambah Jenis Hewan</p><p className="mt-1 text-sm text-muted">Ajukan jenis hewan baru di luar daftar yang tersedia saat ini.</p><Button className="mt-4" variant="outline" onClick={() => setOpen('hewan')}>Ajukan jenis hewan</Button></Card>
      </div>
      <p className="text-xs text-muted">Permintaan baru berstatus Menunggu dan baru aktif setelah disetujui admin. Penjual tidak dapat menambahkan data master secara langsung.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <RequestHistory title="Riwayat Permintaan Kategori Produk" empty="Belum ada permintaan kategori." items={cats.map((r) => ({ ...r, sub: `Hewan: ${r.animal === 'semua' ? 'Semua hewan' : animalName(r.animal)}` }))} />
        <RequestHistory title="Riwayat Permintaan Jenis Hewan" empty="Belum ada permintaan jenis hewan." items={animals.map((r) => ({ ...r, sub: r.altNames ? `Alias: ${r.altNames}` : 'Jenis hewan' }))} />
      </div>
      <Modal wide open={open === 'kategori'} onClose={() => setOpen(null)} title="Request Tambah Kategori Produk">{open === 'kategori' && <CategoryRequestForm onDone={() => setOpen(null)} />}</Modal>
      <Modal wide open={open === 'hewan'} onClose={() => setOpen(null)} title="Request Tambah Jenis Hewan">{open === 'hewan' && <AnimalRequestForm onDone={() => setOpen(null)} />}</Modal>
    </div>
  )
}

export default CategoryRequestSeller
