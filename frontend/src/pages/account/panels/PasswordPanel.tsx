import { useState } from 'react'
import { Button, Card, Field, Input } from '@/components/ui'
import { useStore } from '@/store'

export function PasswordPanel() {
  const { changePassword, toast } = useStore()
  const [f, setF] = useState({ old: '', next: '', confirm: '' })
  const [err, setErr] = useState('')
  return (
    <Card className="p-6"><p className="mb-4 font-bold">Ubah kata sandi</p>
      <form className="grid max-w-md gap-4" onSubmit={async (e) => {
        e.preventDefault(); setErr('')
        if (f.next !== f.confirm) return setErr('Konfirmasi kata sandi tidak sama.')
        const r = await changePassword(f.old, f.next)
        if (r) { setErr(r); toast(r, 'err') } else setF({ old: '', next: '', confirm: '' })
      }}>
        <Field label="Kata sandi saat ini"><Input type="password" autoComplete="current-password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></Field>
        <Field label="Kata sandi baru" hint="Minimal 6 karakter"><Input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <Field label="Ulangi kata sandi baru" error={err}><Input type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <Button className="w-fit" disabled={!f.old || !f.next}>Simpan Perubahan</Button>
      </form>
    </Card>
  )
}

export default PasswordPanel
