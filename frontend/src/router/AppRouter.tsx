/**
 * DAFTAR HALAMAN (routing). Semua URL memakai hash, mis. `#/produk/12`.
 * Untuk menambah halaman: buat file di `src/pages/...`, lalu tambahkan satu baris di bawah.
 */

import type { ReactNode } from 'react'
import { Button, Empty } from '@/components/ui'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { Wrap } from '@/components/layout/PageWrap'
import { useStore } from '@/store'
import { go, useHashRoute } from './navigation'
import RoleGuard from './RoleGuard'

import HomePage from '@/pages/shop/HomePage'
import CatalogPage from '@/pages/shop/CatalogPage'
import ProductDetailPage from '@/pages/shop/ProductDetailPage'
import WishlistPage from '@/pages/shop/WishlistPage'
import CartPage from '@/pages/shop/CartPage'
import CheckoutPage from '@/pages/checkout/CheckoutPage'
import PaymentPage from '@/pages/checkout/PaymentPage'
import ConfirmationPage from '@/pages/checkout/ConfirmationPage'
import OrdersPage from '@/pages/orders/OrdersPage'
import OrderTrackPage from '@/pages/orders/OrderTrackPage'
import ProfilePage from '@/pages/account/ProfilePage'
import NotificationsPage from '@/pages/account/NotificationsPage'
import AuthPage from '@/pages/auth/AuthPage'
import AboutPage from '@/pages/info/AboutPage'
import HelpPage from '@/pages/info/HelpPage'
import SellerApp from '@/pages/dashboard/seller/SellerApp'
import AdminApp from '@/pages/dashboard/admin/AdminApp'

export default function AppRouter() {
  const full = useHashRoute()
  const { user } = useStore()
  const [path, qs] = full.split('?')
  const query = new URLSearchParams(qs)
  const seg = path.split('/').filter(Boolean)

  // Dashboard penjual & admin (punya tata letak sendiri)
  if (seg[0] === 'penjual' || seg[0] === 'admin') {
    const need = seg[0] === 'penjual' ? 'penjual' : 'admin'
    if (user?.role !== need) return <RoleGuard text={`Halaman ini khusus akun ${need}. Silakan masuk dengan akun ${need}.`} />
    return need === 'penjual' ? <SellerApp path={path} /> : <AdminApp path={path} />
  }

  const needBuyer = ['checkout', 'bayar', 'pesanan', 'akun'].includes(seg[0])
  const needLogin = seg[0] === 'notifikasi'
  let page: ReactNode
  if ((needBuyer || needLogin) && !user) page = <AuthPage mode="masuk" next={path} />
  else if (needBuyer && user && user.role !== 'pembeli') page = <Wrap className="py-20"><Empty title="Khusus pembeli" text="Fitur ini untuk akun pembeli. Gunakan dashboard sesuai peran Anda." action={<Button onClick={() => go(user.role === 'admin' ? '/admin' : '/penjual')}>Ke dashboard</Button>} /></Wrap>
  else if (!seg.length) page = <HomePage />
  else if (seg[0] === 'produk' && seg[1]) page = <ProductDetailPage id={+seg[1]} />
  else if (seg[0] === 'produk') page = <CatalogPage key={qs} query={query} />
  else if (seg[0] === 'wishlist') page = <WishlistPage />
  else if (seg[0] === 'keranjang') page = <CartPage />
  else if (seg[0] === 'checkout') page = <CheckoutPage />
  else if (seg[0] === 'bayar') page = <PaymentPage id={seg[1]} />
  else if (seg[0] === 'pesanan' && seg[2] === 'sukses') page = <ConfirmationPage id={seg[1]} />
  else if (seg[0] === 'pesanan' && seg[1]) page = <OrderTrackPage id={seg[1]} />
  else if (seg[0] === 'pesanan') page = <OrdersPage key={qs} reviewFor={query.get('ulas') ?? undefined} />
  else if (seg[0] === 'akun') page = <ProfilePage key={qs} tab={query.get('tab') ?? 'profil'} />
  else if (seg[0] === 'tentang') page = <AboutPage />
  else if (seg[0] === 'bantuan') page = <HelpPage key={qs} category={query.get('kategori') ?? undefined} />
  else if (seg[0] === 'notifikasi') page = <NotificationsPage />
  else if (seg[0] === 'masuk' || seg[0] === 'daftar') page = <AuthPage key={seg[0]} mode={seg[0]} next={query.get('lanjut') ?? undefined} />
  else page = <Wrap className="py-20"><Empty title="Halaman tidak ditemukan" text="Tautan yang Anda buka tidak tersedia." action={<Button onClick={() => go('/')}>Ke beranda</Button>} /></Wrap>

  const bare = seg[0] === 'masuk' || seg[0] === 'daftar' || ((needBuyer || needLogin) && !user)
  return (
    <div className="flex min-h-screen flex-col">
      <Header path={full} />
      <main className="flex-1">{page}</main>
      {!bare && <Footer />}
    </div>
  )
}
