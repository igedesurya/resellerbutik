export function rupiah(value) {
  const number = Number(value || 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(number)
}

const grouping = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/** An amount for an input field, grouped the way it is typed: 150000 -> "150.000". */
export function plainAmount(value) {
  if (value == null || value === '') return ''
  const number = Number(value)
  return Number.isFinite(number) ? grouping.format(Math.round(number)) : ''
}

/**
 * Whole rupiah from what was typed: "Rp 150.000", "150.000" and "150000" all give "150000".
 * Anything after a comma is cents and dropped.
 */
export function amountValue(raw) {
  return String(raw ?? '').split(',')[0].replace(/\D/g, '').replace(/^0+(?=\d)/, '')
}

/** Regroups a [data-money] field while typing, keeping the caret after the same digit. */
export function regroupAmount(input) {
  const digitsBefore = amountValue(input.value.slice(0, input.selectionStart ?? input.value.length)).length
  const digits = amountValue(input.value)
  input.value = digits ? grouping.format(Number(digits)) : ''
  let caret = 0
  for (let seen = 0; caret < input.value.length && seen < digitsBefore; caret++) {
    if (/\d/.test(input.value[caret])) seen++
  }
  input.setSelectionRange?.(caret, caret)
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
