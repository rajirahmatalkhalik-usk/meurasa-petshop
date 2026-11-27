/**
 * Dashboard penjual — URL: #/penjual/...
 */

import { BarChart3, Boxes, ClipboardList, FolderPlus, LayoutDashboard, Package, Star, Store, Truck } from 'lucide-react'
import { CategoryRequestSeller } from './SellerRequests'
import { StoreProfile } from './StoreProfile'
import { Empty } from '@/components/ui'
import { type NavItem, Shell } from '@/pages/dashboard/components/DashboardShell'
import { OrderAdmin } from '@/pages/dashboard/shared/OrderDetail'
import { OrdersTable } from '@/pages/dashboard/shared/OrdersTable'
import { Overview } from '@/pages/dashboard/shared/Overview'
import { ProductsManager } from '@/pages/dashboard/shared/ProductsManager'
import { Reports } from '@/pages/dashboard/shared/Reports'
import { ReviewsPanel } from '@/pages/dashboard/shared/ReviewsPanel'
import { StockManager } from '@/pages/dashboard/shared/StockManager'
import { useStore } from '@/store'

const SELLER_NAV: NavItem[] = [
  ['Ringkasan', '/penjual', LayoutDashboard], ['Produk', '/penjual/produk', Package, 'produk'], ['Stok', '/penjual/stok', Boxes, 'produk'],
  ['Pesanan', '/penjual/pesanan', ClipboardList, 'pesanan'], ['Pengiriman', '/penjual/pengiriman', Truck, 'pesanan'], ['Ulasan', '/penjual/ulasan', Star, 'ulasan'],
  ['Ajukan kategori & hewan', '/penjual/kategori', FolderPlus, 'produk'], ['Laporan', '/penjual/laporan', BarChart3, 'laporan'], ['Profil toko', '/penjual/toko', Store, 'toko'],
]

export function SellerApp({ path }: { path: string }) {
  const { user } = useStore()
  const sub = path.replace(/^\/penjual\/?/, '')
  const [seg, id] = sub.split('/')
  const titles: Record<string, string> = { '': 'Ringkasan', produk: 'Manajemen produk', stok: 'Manajemen stok', pesanan: 'Daftar pesanan', pengiriman: 'Pengelolaan pengiriman', ulasan: 'Ulasan produk toko', kategori: 'Permintaan kategori & jenis hewan', laporan: 'Laporan penjualan', toko: 'Profil toko' }
  const perms = user?.perms ?? []
  const nav = SELLER_NAV.filter((n) => !n[3] || perms.includes(n[3]))
  const need = SELLER_NAV.find((n) => n[1] === `/penjual/${seg}`)?.[3]
  if (need && !perms.includes(need)) return <Shell path={path} nav={nav} title="Akses terbatas"><Empty title="Tidak memiliki akses" text="Peran Anda tidak memiliki hak akses ke halaman ini. Hubungi pemilik toko atau admin." /></Shell>
  return (
    <Shell path={path} nav={nav} title={titles[seg] ?? 'Dashboard'}>
      {seg === '' && <Overview base="/penjual" />}
      {seg === 'produk' && <ProductsManager />}
      {seg === 'stok' && <StockManager />}
      {seg === 'pesanan' && (id ? <OrderAdmin id={id} back="/penjual/pesanan" /> : <OrdersTable base="/penjual/pesanan" />)}
      {seg === 'pengiriman' && <OrdersTable base="/penjual/pesanan" filter={['dikemas', 'dikirim']} />}
      {seg === 'ulasan' && <ReviewsPanel mode="penjual" />}
      {seg === 'kategori' && <CategoryRequestSeller />}
      {seg === 'laporan' && <Reports />}
      {seg === 'toko' && <StoreProfile />}
    </Shell>
  )
}

export default SellerApp
