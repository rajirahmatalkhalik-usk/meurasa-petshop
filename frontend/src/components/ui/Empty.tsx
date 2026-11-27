/**
 * Tampilan kosong (tidak ada data).
 */

import { type ReactNode } from 'react'
import { PackageOpen } from 'lucide-react'

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-sage-soft text-sage"><PackageOpen className="size-6" /></div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export default Empty
