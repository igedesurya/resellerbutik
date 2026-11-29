import { api, session, withQuery } from '../api'
import { esc, localDate, monthStart, rupiah, waktu } from '../format'

export async function mountHome(root) {
  let error = ''
  let summary = null
  let portal = null
  let rows = []
  try {
    if (session.user?.role === 'BOUTIQUE') {
      portal = await api('/api/portal/summary')
    } else {
      const from = monthStart()
      const to = localDate()
      summary = await api(withQuery('/api/finance/summary', { from, to }))
      rows = (await api(withQuery('/api/finance/transactions', { from, to }))).slice(0, 6)
    }
  } catch (err) {
    error = err.message
  }

  const stats = portal
    ? [
        ['Hutang', rupiah(portal.debt)],
        ['Lebih bayar', rupiah(portal.credit)],
        ['Di rak', portal.inStock],
        ['Laku', portal.sold],
      ]
    : summary
      ? [
          ['Kas', rupiah(summary.cashBalance)],
          ['Laba bulan ini', rupiah(summary.profit)],
          ['Hutang butik', rupiah(summary.totalDebt)],
          ['Siap jual', summary.itemsInStock],
        ]
      : []

  root.innerHTML = `
    <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">${portal ? 'Butik' : 'Hari ini'}</p>
    <h1 class="font-serif text-4xl">${esc(session.user?.name || '')}</h1>
    ${error ? `<p class="mt-4 text-sm text-rose-700">${esc(error)}</p>` : ''}
    <div class="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      ${stats.map(([label, value], index) => `
        <article class="${index === 0 ? 'bg-ink text-stone-100' : 'bg-card'} rounded-[1.3rem] p-4">
          <p class="text-sm ${index === 0 ? 'text-stone-400' : 'text-stone-500'}">${label}</p>
          <p class="mt-3 font-serif text-3xl">${value}</p>
        </article>
      `).join('')}
    </div>
    ${summary ? `<section class="mt-6 rounded-[1.3rem] bg-card p-4">
      <h2 class="font-serif text-2xl">Terbaru</h2>
      ${rows.length === 0 ? '<p class="mt-3 text-sm text-stone-500">Belum ada transaksi bulan ini.</p>' : `<ul class="mt-2 divide-y divide-line">${rows.map((row) => `
        <li class="flex items-center justify-between gap-3 py-3 text-sm">
          <span><span class="block">${esc(row.label)}</span><span class="text-stone-500">${waktu(row.at)}</span></span>
          <span class="${row.direction === 'IN' ? 'text-moss' : 'text-clay'}">${row.direction === 'IN' ? '+' : '−'}${rupiah(row.amount)}</span>
        </li>`).join('')}</ul>`}
    </section>` : ''}
    ${session.user?.role !== 'BOUTIQUE' ? '<a href="/barang" data-nav class="btn mt-6">Ke rak barang</a>' : ''}
  `
}
