/**
 * Pesan bantuan / keluhan.
 * Endpoint: POST /tickets (publik), POST /tickets/:id/messages, PATCH /tickets/:id/status
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type Ticket, type TicketStatus } from '@/types'

export function createHelpActions({ call, run, toast }: ActionContext) {
  return {
    /** Mengembalikan { id } bila berhasil atau { error }. */
    async submitTicket(t: Pick<Ticket, 'name' | 'contact' | 'category' | 'orderId' | 'subject'> & { message: string }): Promise<{ id: string } | { error: string }> {
      const r = await call(() => api.post<Ticket>('/tickets', { ...t, orderId: t.orderId || undefined }))
      return r.ok ? { id: r.data.id } : { error: r.error }
    },
    async replyTicket(id: string, text: string, _by?: 'pengguna' | 'admin') { return run(() => api.post(`/tickets/${encodeURIComponent(id)}/messages`, { text }), 'Balasan terkirim') },
    setTicketStatus(id: string, status: TicketStatus) { return run(() => api.patch(`/tickets/${encodeURIComponent(id)}/status`, { status }), 'Status pesan diperbarui') },
  }
}
