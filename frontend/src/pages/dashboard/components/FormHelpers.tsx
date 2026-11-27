/**
 * Pesan error dan kotak pencarian untuk dashboard.
 */

import { Search } from 'lucide-react'
import { Input } from '@/components/ui'

export const Err = ({ e }: { e?: string | null }) => (e ? <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{e}</p> : null)

export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div className="relative w-full md:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input className="h-10 pl-9" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></div>
)
