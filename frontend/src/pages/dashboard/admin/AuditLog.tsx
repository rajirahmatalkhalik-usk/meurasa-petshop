import { Card } from '@/components/ui'
import { tgl } from '@/lib/format'
import { useStore } from '@/store'

export function LogItems({ n }: { n?: number }) {
  const { db } = useStore()
  return <ol className="space-y-3">{db.logs.slice(0, n).map((l) => <li key={l.id} className="flex gap-3 text-sm"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange" /><span><b>{l.actor}</b> <span className="text-ink/75">{l.action}</span><span className="block text-xs text-muted">{tgl(l.at, true)}</span></span></li>)}</ol>
}

export const LogList = () => <Card className="p-6"><LogItems /></Card>

export default LogList
