/**
 * STATE TERPUSAT aplikasi (React Context).
 *
 * Alur data:
 *   komponen → useStore() → aksi di store/actions/*.ts → lib/api.ts → REST API Laravel → MongoDB
 *                                   ↑ setelah perubahan, snapshot `GET /bootstrap` dimuat ulang ↓
 *   state `db` (hanya di memori, hasil snapshot sesuai peran) → komponen
 *
 * Tidak ada data operasional di localStorage; hanya token sesi (lib/api.ts).
 * Keranjang & wishlist tamu (belum login) hidup di memori dan digabung ke akun saat login.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import type { BootstrapMeta, DB, Toast } from '@/types'
import { api, errorMessage, setUnauthorizedHandler, tokenStore } from '@/lib/api'
import { createSelectors } from './selectors'
import type { ActionContext, Result } from './context'
import { createAuthActions } from './actions/auth'
import { createCartActions } from './actions/cart'
import { createOrdersActions } from './actions/orders'
import { createProductsActions } from './actions/products'
import { createReviewsActions } from './actions/reviews'
import { createAccountActions } from './actions/account'
import { createHelpActions } from './actions/help'
import { createCatalogActions } from './actions/catalog'
import { createShopActions } from './actions/shop'
import { createUsersActions } from './actions/users'
import { createSystemActions } from './actions/system'

interface Snapshot { db: DB; meta: BootstrapMeta }

function useAppStore() {
  const [db, setDb] = useState<DB | null>(null)
  const [meta, setMeta] = useState<BootstrapMeta>({ payment: { driver: 'midtrans', configured: true, expiryHours: 24, channels: [], codLabel: 'Bayar di Tempat (COD)' } })
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const seq = useRef(0)

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  /** Memuat snapshot. Respons lama (yang kalah cepat dari permintaan lebih baru) diabaikan. */
  const refresh = useCallback(async () => {
    const mine = ++seq.current
    try {
      const snap = await api.get<Snapshot>('/bootstrap')
      if (mine !== seq.current) return
      setDb((prev) => ({
        ...snap.db,
        // Tamu: pertahankan keranjang/wishlist di memori.
        cart: snap.db.sessionId === null ? (prev?.sessionId === null ? prev.cart : []) : snap.db.cart,
        wishlist: snap.db.sessionId === null ? (prev?.sessionId === null ? prev.wishlist : []) : snap.db.wishlist,
      }))
      setMeta(snap.meta)
      setLoadError(null)
    } catch (e) {
      if (mine !== seq.current) return
      // Jangan menimpa data yang sudah tampil; error layar penuh hanya saat belum ada data sama sekali.
      setDb((prev) => { if (prev) toast(errorMessage(e), 'err'); else setLoadError(errorMessage(e)); return prev })
    }
  }, [toast])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    setUnauthorizedHandler(() => { tokenStore.clear(); toast('Sesi berakhir. Silakan masuk kembali.', 'err'); void refresh() })
    return () => setUnauthorizedHandler(null)
  }, [refresh, toast])

  const retry = () => { setLoadError(null); void refresh() }

  return { db, meta, loadError, retry, toasts, toast, refresh, setDb }
}

type Core = ReturnType<typeof useAppStore>

function buildStore(core: Core & { db: DB }) {
  const { db, meta, toasts, toast, refresh, setDb } = core
  const user = db.users.find((u) => u.id === db.sessionId) ?? null
  const patch = (fn: (d: DB) => Partial<DB>) => setDb((d) => (d ? { ...d, ...fn(d) } : d))
  const selectors = createSelectors(db)

  const call = async <T,>(fn: () => Promise<T>, reload = true): Promise<Result<T>> => {
    try {
      const data = await fn()
      if (reload) await refresh()
      return { ok: true, data }
    } catch (e) {
      return { ok: false, error: errorMessage(e) }
    }
  }
  const run = async (fn: () => Promise<unknown>, successText?: string) => {
    const r = await call(fn)
    if (r.ok) { if (successText) toast(successText) } else toast(r.error, 'err')
    return r.ok
  }

  const ctx: ActionContext = { db, user, patch, refresh, call, run, toast, product: selectors.product, isOwner: selectors.isOwner }

  return {
    db, user, meta, toasts, toast, refresh, ...selectors,
    ...createAuthActions(ctx), ...createCartActions(ctx), ...createOrdersActions(ctx), ...createProductsActions(ctx),
    ...createReviewsActions(ctx), ...createAccountActions(ctx), ...createHelpActions(ctx), ...createCatalogActions(ctx),
    ...createShopActions(ctx), ...createUsersActions(ctx), ...createSystemActions(ctx),
  }
}

export type Store = ReturnType<typeof buildStore>
const Ctx = createContext<Store | null>(null)

function FullPage({ children }: { children: ReactNode }) {
  return <div className="paper grid min-h-screen place-items-center px-6 text-center">{children}</div>
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const core = useAppStore()
  const store = useMemo(() => (core.db ? buildStore({ ...core, db: core.db }) : null), [core])

  if (!store) {
    if (core.loadError) {
      return (
        <FullPage>
          <div role="alert" className="max-w-md">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-orange-soft text-orange-deep"><AlertCircle className="size-6" /></span>
            <h1 className="mt-4 text-xl font-extrabold">Tidak dapat memuat data</h1>
            <p className="mt-2 text-sm text-muted">{core.loadError}</p>
            <button onClick={core.retry} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sage px-5 py-2.5 text-sm font-bold text-white hover:bg-sage-deep"><RefreshCw className="size-4" />Coba lagi</button>
          </div>
        </FullPage>
      )
    }
    return <FullPage><div role="status" className="flex items-center gap-2 text-sm font-semibold text-muted"><Loader2 className="size-5 animate-spin text-sage" />Memuat data…</div></FullPage>
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

/** Ambil data & aksi dari mana saja: `const { db, user, addToCart } = useStore()`. */
export const useStore = () => useContext(Ctx)!

export default StoreProvider
