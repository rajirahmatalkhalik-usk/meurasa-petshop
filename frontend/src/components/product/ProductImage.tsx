import { useState } from 'react'
import { cx } from '@/lib/cx'
import { img } from '@/lib/image'
import { type Product } from '@/types'

export function ProductImage({ p, src, className = '' }: { p: Pick<Product, 'image' | 'name'>; src?: string; className?: string }) {
  const [loaded, setLoaded] = useState(false)
  const ref = img(src ?? p.image)
  if (!ref) return (
    <div className={cx('grid place-items-center overflow-hidden bg-cream-deep', className)} aria-label={`${p.name} (belum ada gambar)`}>
      <div className="flex flex-col items-center gap-1 p-2 text-center"><img src="/brand/favicon.png" alt="" className="size-1/3 max-h-20 min-h-6 min-w-6 opacity-40 grayscale" /><span className="text-[10px] font-semibold text-muted max-sm:hidden">Belum ada gambar</span></div>
    </div>
  )
  return (
    <div className={cx('relative overflow-hidden bg-cream-deep', className)}>
      <img key={ref} src={ref} alt={p.name} loading="lazy" onLoad={() => setLoaded(true)}
        className={cx('h-full w-full object-cover transition duration-500', loaded ? 'opacity-100' : 'opacity-0')} />
      {!loaded && <div className="absolute inset-0 animate-pulse bg-cream-deep" />}
    </div>
  )
}

export default ProductImage
