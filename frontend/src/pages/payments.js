import { api } from '../api'
import { esc, rupiah, waktu } from '../format'

export async function mountPayments(root) {
  let error = ''
  let summary = null
  let payments = []
  let payables = []
  try {
    summary = await api('/api/portal/summary')
    payments = await api('/api/portal/payments')
    payables = await api('/api/portal/payables')
  } catch (err) {
    error = err.message
  }
  root.innerHTML = `
    <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Hak butik</p>
    <h1 class="font-serif text-4xl">Pembayaran</h1>
    ${summary ? `<p class="mt-1 text-sm text-stone-500">${esc(summary.boutiqueName)}</p>` : ''}
    ${error ? `<p class="mt-3 text-sm text-rose-700">${esc(error)}</p>` : ''}
    ${summary ? `<div class="mt-5 grid gap-3 sm:grid-cols-2">
      <article class="rounded-[1.3rem] bg-ink p-4 text-stone-100"><p class="text-sm text-stone-400">Sisa hutang</p><p class="mt-2 font-serif text-3xl">${rupiah(summary.debt)}</p></article>
      <article class="rounded-[1.3rem] bg-card p-4"><p class="text-sm text-stone-500">Lebih bayar</p><p class="mt-2 font-serif text-3xl">${rupiah(summary.credit)}</p></article>
    </div>` : ''}
    <section class="mt-4 rounded-[1.3rem] bg-card p-4">
      <h2 class="font-serif text-2xl">Hutang terbuka</h2>
      ${payables.length === 0 ? '<p class="mt-3 text-sm text-stone-500">Tidak ada hutang terbuka.</p>' : `<ul class="mt-2 divide-y divide-line text-sm">${payables.map((row) => `
        <li class="flex justify-between gap-3 py-3"><span>${esc(row.itemName)} · ${row.source === 'DAMAGE' ? 'Rusak' : 'Laku'}</span><span>${rupiah(row.remaining)}</span></li>`).join('')}</ul>`}
    </section>
    <section class="mt-3 rounded-[1.3rem] bg-card p-4">
      <h2 class="font-serif text-2xl">Sudah dibayar</h2>
      ${payments.length === 0 ? '<p class="mt-3 text-sm text-stone-500">Belum ada pembayaran.</p>' : `<ul class="mt-2 divide-y divide-line text-sm">${payments.map((row) => `
        <li class="flex justify-between gap-3 py-3"><span>${waktu(row.paidAt)}</span><span>${rupiah(row.amount)}</span></li>`).join('')}</ul>`}
    </section>
  `
}
