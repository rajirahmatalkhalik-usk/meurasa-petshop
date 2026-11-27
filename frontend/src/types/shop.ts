/**
 * Tipe data profil toko dan log aktivitas (audit log).
 * Calon tabel database: shops, audit_logs.
 */

export interface Shop {
  id: number; name: string; ownerId: number; description: string; address: string; phone: string; wa: string; email: string
  hours: string; instagram: string; tiktok: string; facebook: string
}

export interface Log { id: number; at: string; actor: string; action: string; ref?: string }
