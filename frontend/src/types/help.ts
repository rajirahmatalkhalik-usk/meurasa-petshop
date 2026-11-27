/**
 * Tipe data pesan bantuan / keluhan (tiket).
 * Calon tabel database: tickets, ticket_messages.
 */

export type TicketStatus = 'baru' | 'diproses' | 'dijawab' | 'selesai'

export interface Ticket {
  id: string; userId?: number; name: string; contact: string; category: string; orderId?: string
  subject: string; status: TicketStatus; createdAt: string; updatedAt: string
  thread: { by: 'pengguna' | 'admin'; name: string; text: string; at: string }[]
}
