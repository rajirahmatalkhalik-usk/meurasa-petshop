/**
 * Logo resmi Meurasa (file di public/brand/).
 */

import { cx } from '@/lib/cx'

/* Logo: hanya potongan resmi, tidak pernah digambar ulang. Latar krem bawaan logo dijaga. */
export function Logo({ variant = 'horizontal', className = '' }: { variant?: 'horizontal' | 'vertical' | 'favicon'; className?: string }) {
  const src = { horizontal: '/brand/logo-horizontal.png', vertical: '/brand/logo-vertical.png', favicon: '/brand/favicon.png' }[variant]
  return <img src={src} alt="Meurasa Pet Shop" className={cx('select-none object-contain', className)} draggable={false} />
}

export default Logo
