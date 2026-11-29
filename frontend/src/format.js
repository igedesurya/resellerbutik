export function rupiah(value) {
  const number = Number(value || 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(number)
}

export function plainAmount(value) {
  if (value == null || value === '') return ''
  const number = Number(value)
  return Number.isFinite(number) ? String(Math.round(number)) : ''
}

export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function monthStart() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}-01`
}

export function waktu(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export const statusLabel = {
  IN_STOCK: 'Siap jual',
  SOLD: 'Laku',
  RETURNED: 'Kembali',
  DAMAGED: 'Rusak',
}

export const roleLabel = {
  OWNER: 'Pemilik',
  STAFF: 'Staf',
  BOUTIQUE: 'Butik',
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]))
}
