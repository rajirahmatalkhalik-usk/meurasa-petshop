/**
 * Masuk & daftar — URL: #/masuk, #/daftar
 */

import { useState } from 'react'
import { Button, Field, Input, Logo } from '@/components/ui'
import { go } from '@/router/navigation'
import { useStore } from '@/store'

export function Auth({ mode, next }: { mode: 'masuk' | 'daftar'; next?: string }) {
  const { login, register, toast } = useStore()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const home = (role: string) => next ?? (role === 'penjual' ? '/penjual' : role === 'admin' ? '/admin' : '/')
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault(); setErr('')
    if (mode === 'daftar') {
      if (f.name.length < 3) return setErr('Nama minimal 3 karakter.')
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Format email tidak valid.')
      if (f.password.length < 6) return setErr('Kata sandi minimal 6 karakter.')
    }
    setLoading(true)
    const r = mode === 'daftar' ? await register(f.name, f.email, f.phone, f.password) : await login(f.email, f.password)
    setLoading(false)
    if (typeof r === 'string') return setErr(r)
    toast(`Selamat datang, ${r.name.split(' ')[0]}!`); go(home(r.role))
  }
  return (
    <div className="fade-in grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="paper hidden flex-col items-center justify-center gap-8 border-r border-line p-12 lg:flex">
        <Logo variant="vertical" className="w-72" />
        <p className="max-w-xs text-center text-muted">Toko perlengkapan hewan kecil kebanggaan Banda Aceh — sejak hari pertama, dengan cinta.</p>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <Logo variant="vertical" className="mx-auto mb-8 w-40 lg:hidden" />
          <h1 className="text-3xl font-extrabold">{mode === 'masuk' ? 'Masuk ke akun' : 'Buat akun baru'}</h1>
          <p className="mt-1 text-sm text-muted">{mode === 'masuk' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button className="font-semibold text-sage underline-offset-2 hover:underline" onClick={() => go(mode === 'masuk' ? '/daftar' : '/masuk')}>{mode === 'masuk' ? 'Daftar' : 'Masuk'}</button></p>
          <form className="mt-8 space-y-4" onSubmit={submit}>
            {mode === 'daftar' && <><Field label="Nama lengkap"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="No. HP"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="08…" /></Field></>}
            <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nama@email.com" /></Field>
            <Field label="Kata sandi"><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
            {err && <p className="rounded-xl bg-danger/10 px-3 py-2.5 text-sm text-danger">{err}</p>}
            <Button size="lg" className="w-full" loading={loading}>{mode === 'masuk' ? 'Masuk' : 'Daftar'}</Button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Auth
