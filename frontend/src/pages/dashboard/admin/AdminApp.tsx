/**
 * Dashboard admin — URL: #/admin/...
 */

import { BarChart3, CreditCard, LayoutDashboard, LifeBuoy, MessageSquare, Package, ScrollText, Settings, Store, Tags, TicketPercent, Users } from 'lucide-react'
import { AdminOverview } from './AdminOverview'
import { LogList } from './AuditLog'
import { CategoriesMgr } from './CategoriesMgr'
import { HelpInbox } from './HelpInbox'
import { SellersMgr } from './SellersMgr'
import { SettingsMgr } from './SiteSettings'
import { UsersMgr } from './UsersMgr'
import { VoucherShipping } from './VoucherShipping'
import { type NavItem, Shell } from '@/pages/dashboard/components/DashboardShell'
import { OrderAdmin } from '@/pages/dashboard/shared/OrderDetail'
import { OrdersTable } from '@/pages/dashboard/shared/OrdersTable'
import { ProductsManager } from '@/pages/dashboard/shared/ProductsManager'
import { Reports } from '@/pages/dashboard/shared/Reports'
import { ReviewsPanel } from '@/pages/dashboard/shared/ReviewsPanel'

const ADMIN_NAV: NavItem[] = [
  ['Ringkasan', '/admin', LayoutDashboard], ['Pengguna', '/admin/pengguna', Users], ['Penjual', '/admin/penjual', Store], ['Kategori & hewan', '/admin/kategori', Tags],
  ['Produk', '/admin/produk', Package], ['Pesanan & bayar', '/admin/pesanan', CreditCard], ['Voucher & ongkir', '/admin/voucher', TicketPercent], ['Ulasan', '/admin/ulasan', MessageSquare],
  ['Pesan bantuan', '/admin/bantuan', LifeBuoy], ['Laporan', '/admin/laporan', BarChart3],
  ['Log aktivitas', '/admin/log', ScrollText], ['Pengaturan', '/admin/pengaturan', Settings],
]

export function AdminApp({ path }: { path: string }) {
  const sub = path.replace(/^\/admin\/?/, '')
  const [seg, id] = sub.split('/')
  const titles: Record<string, string> = { '': 'Ringkasan sistem', pengguna: 'Manajemen pengguna', penjual: 'Manajemen penjual', kategori: 'Kategori & jenis hewan', produk: 'Manajemen produk', pesanan: 'Pesanan & pembayaran', ulasan: 'Manajemen ulasan', bantuan: 'Pesan bantuan', voucher: 'Voucher & pengiriman', laporan: 'Laporan', log: 'Log aktivitas', pengaturan: 'Pengaturan website' }
  return (
    <Shell path={path} nav={ADMIN_NAV} title={titles[seg] ?? 'Admin'}>
      {seg === '' && <AdminOverview />}
      {seg === 'pengguna' && <UsersMgr />}
      {seg === 'penjual' && <SellersMgr />}
      {seg === 'kategori' && <CategoriesMgr />}
      {seg === 'produk' && <ProductsManager />}
      {seg === 'pesanan' && (id ? <OrderAdmin id={id} back="/admin/pesanan" /> : <OrdersTable base="/admin/pesanan" />)}
      {seg === 'ulasan' && <ReviewsPanel mode="admin" />}
      {seg === 'bantuan' && <HelpInbox />}
      {seg === 'voucher' && <VoucherShipping />}
      {seg === 'laporan' && <Reports />}
      {seg === 'log' && <LogList />}
      {seg === 'pengaturan' && <SettingsMgr />}
    </Shell>
  )
}

export default AdminApp
