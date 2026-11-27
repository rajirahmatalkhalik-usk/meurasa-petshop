/**
 * Tampilan kanal pembayaran. Daftar kanal yang tersedia berasal dari server (`meta.payment.channels`);
 * file ini hanya memberi warna placeholder logo. Logo resmi bank/gerai tidak disertakan.
 */

export const CHANNEL_COLOR: Record<string, string> = {
  bca: '#0060af', bni: '#f15a23', bri: '#00529c', cimb: '#b4122a', permata: '#00863d', bsi: '#00a39d', seabank: '#ff6a00',
  qris: '#e11b22', alfamart: '#e30613', indomaret: '#0057a8',
}

export const PAYMENT_GROUP_LABEL = { va: 'Transfer Virtual Account', qr: 'QRIS', store: 'Bayar di Gerai' } as const
export const COD_ID = 'cod'
