/**
 * Pengaturan website (admin).
 * Endpoint: PUT /settings
 */

import { api } from '@/lib/api'
import { type ActionContext } from '@/store/context'
import { type DB } from '@/types'

export function createSystemActions({ run }: ActionContext) {
  return {
    setSettings(s: Partial<DB['settings']>) { return run(() => api.put('/settings', s), 'Pengaturan disimpan') },
  }
}
