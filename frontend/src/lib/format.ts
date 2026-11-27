/**
 * Format angka Rupiah dan tanggal/jam WIB.
 */

export const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID')

export const tgl = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }) + (withTime ? ' WIB' : '')

/** Jam saat ini dalam zona WIB (UTC+7). */
export const wibHour = (d = new Date()) => (d.getUTCHours() + 7) % 24
