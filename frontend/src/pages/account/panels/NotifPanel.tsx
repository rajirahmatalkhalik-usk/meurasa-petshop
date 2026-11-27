import { useState } from 'react'
import { Button, Card, Toggle } from '@/components/ui'
import { DEFAULT_PREFS, NOTIF_LABEL } from '@/constants'
import { useStore } from '@/store'
import { type NotifKey } from '@/types'

export function NotifPanel() {
  const { user, setNotifPrefs } = useStore()
  const [p, setP] = useState<Record<NotifKey, boolean>>({ ...DEFAULT_PREFS, ...user!.notifPrefs })
  const dirty = JSON.stringify(p) !== JSON.stringify({ ...DEFAULT_PREFS, ...user!.notifPrefs })
  return (
    <Card className="p-6"><p className="font-bold">Preferensi notifikasi</p>
      <p className="mt-1 text-xs text-muted">Notifikasi tampil di pusat notifikasi aplikasi (ikon lonceng). Belum ada pengiriman email atau WhatsApp.</p>
      <div className="mt-4 divide-y divide-line">
        {(Object.keys(NOTIF_LABEL) as NotifKey[]).map((k) => (
          <div key={k} className="flex items-center justify-between gap-4 py-3.5"><span className="text-sm"><b>{NOTIF_LABEL[k][0]}</b><span className="block text-xs text-muted">{NOTIF_LABEL[k][1]}</span></span><Toggle label={NOTIF_LABEL[k][0]} on={p[k]} onChange={(v) => setP({ ...p, [k]: v })} /></div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3"><Button disabled={!dirty} onClick={() => setNotifPrefs(p)}>Simpan</Button>{!dirty && <span className="text-xs text-muted">Semua perubahan tersimpan.</span>}</div>
    </Card>
  )
}

export default NotifPanel
