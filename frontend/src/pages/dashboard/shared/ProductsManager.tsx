import { useState } from 'react'
import { Pencil, Search, Trash2 } from 'lucide-react'
import { ProductForm } from './ProductForm'
import { ProductImage } from '@/components/product/ProductImage'
import { Badge, Button, Card, Input, Modal, Select, Table, Td } from '@/components/ui'
import { cx } from '@/lib/cx'
import { rp } from '@/lib/format'
import { useStore } from '@/store'
import { type Product } from '@/types'

export function ProductsManager() {
  const { db, deleteProduct, user, activeCats, catName } = useStore()
  const [q, setQ] = useState(''); const [cat, setCat] = useState('semua')
  const [modal, setModal] = useState<{ open: boolean; edit?: Product }>({ open: false })
  const [del, setDel] = useState<Product | null>(null)
  const list = db.products.filter((p) => (user?.role === 'admin' || p.shopId === user?.shopId) && p.name.toLowerCase().includes(q.toLowerCase()) && (cat === 'semua' || p.category === cat))
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div className="relative w-full md:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input className="h-10 pl-9" placeholder="Cari produk" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select className="h-10 w-52" value={cat} onChange={(e) => setCat(e.target.value)}><option value="semua">Semua kategori</option>{activeCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Button className="ml-auto" onClick={() => setModal({ open: true })}>+ Tambah produk</Button>
        </div>
        <Table head={['Produk', 'Kategori', 'Harga', 'Stok', 'Terjual', 'Status', '']}>
          {list.map((p) => (
            <tr key={p.id} className="hover:bg-cream/60">
              <Td><div className="flex items-center gap-3"><ProductImage p={p} className="size-11 rounded-lg" /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{p.sku}</p></div></div></Td>
              <Td className="text-muted">{catName(p.category)}</Td>
              <Td className="tabular-nums">{rp(p.price)}</Td>
              <Td><span className={cx('font-semibold tabular-nums', p.stock === 0 ? 'text-danger' : p.stock <= 5 && 'text-orange-deep')}>{p.stock}</span></Td>
              <Td className="tabular-nums text-muted">{p.sold}</Td>
              <Td><Badge tone={p.status === 'aktif' ? 'sage' : 'muted'}>{p.status === 'aktif' ? 'Aktif' : 'Draf'}</Badge></Td>
              <Td><div className="flex gap-1"><button className="grid size-8 place-items-center rounded-lg hover:bg-cream-deep" onClick={() => setModal({ open: true, edit: p })} aria-label="Ubah"><Pencil className="size-4" /></button><button className="grid size-8 place-items-center rounded-lg text-danger hover:bg-danger/10" onClick={() => setDel(p)} aria-label="Hapus"><Trash2 className="size-4" /></button></div></Td>
            </tr>
          ))}
        </Table>
      </Card>
      <Modal wide open={modal.open} onClose={() => setModal({ open: false })} title={modal.edit ? 'Ubah produk' : 'Tambah produk'}>{modal.open && <ProductForm edit={modal.edit} onClose={() => setModal({ open: false })} />}</Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Hapus produk?"><p className="text-sm text-muted">“{del?.name}” akan dihapus dari katalog. Tindakan ini tidak dapat dibatalkan.</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setDel(null)}>Batal</Button><Button variant="danger" onClick={() => { deleteProduct(del!.id); setDel(null) }}>Hapus</Button></div></Modal>
    </>
  )
}

export default ProductsManager
