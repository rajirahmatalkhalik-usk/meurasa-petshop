/**
 * Memuat Snap.js Midtrans sekali saja dan membuka popup pembayaran.
 * Hanya Client Key yang dipakai di browser; Server Key tidak pernah meninggalkan backend.
 */

interface SnapCallbacks { onSuccess?: () => void; onPending?: () => void; onError?: () => void; onClose?: () => void }
declare global { interface Window { snap?: { pay: (token: string, cb: SnapCallbacks) => void } } }

let loading: Promise<void> | null = null

function loadSnap(src: string, clientKey: string): Promise<void> {
  if (window.snap) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.async = true
    s.setAttribute('data-client-key', clientKey)
    s.onload = () => resolve()
    s.onerror = () => { loading = null; s.remove(); reject(new Error('Gagal memuat halaman pembayaran Midtrans. Periksa koneksi internet Anda.')) }
    document.head.appendChild(s)
  })
  return loading
}

export type SnapOutcome = 'success' | 'pending' | 'error' | 'closed'

/** Membuka popup Snap dan menyelesaikan promise saat popup selesai/ditutup. */
export async function paySnap(opts: { snapJsUrl: string; clientKey: string; token: string }): Promise<SnapOutcome> {
  await loadSnap(opts.snapJsUrl, opts.clientKey)
  return new Promise<SnapOutcome>((resolve) => {
    window.snap!.pay(opts.token, {
      onSuccess: () => resolve('success'),
      onPending: () => resolve('pending'),
      onError: () => resolve('error'),
      onClose: () => resolve('closed'),
    })
  })
}
