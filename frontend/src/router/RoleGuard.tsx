/**
 * Layar "akses terbatas" untuk halaman yang butuh peran tertentu.
 */

import { Info } from 'lucide-react'
import { go } from './navigation'
import { Button, Logo } from '@/components/ui'

function Guard({ text }: { text: string }) {
  return (
    <div className="paper grid min-h-screen place-items-center p-6">
      <div className="max-w-sm text-center">
        <Logo variant="vertical" className="mx-auto w-40" />
        <p className="mt-6 flex items-center justify-center gap-2 font-bold"><Info className="size-4 text-orange-deep" />Akses terbatas</p>
        <p className="mt-1 text-sm text-muted">{text}</p>
        <div className="mt-6 flex justify-center gap-2"><Button onClick={() => go('/masuk')}>Masuk</Button><Button variant="outline" onClick={() => go('/')}>Ke toko</Button></div>
      </div>
    </div>
  )
}

export default Guard
