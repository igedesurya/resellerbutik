import { api, session, withQuery } from '../api'
import { esc, localDate, monthStart, rupiah, waktu } from '../format'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || ''
}

function today() {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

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
      rows = (await api(withQuery('/api/finance/transactions', { from, to, size: 6 }))).items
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
    <p class="eyebrow">${portal ? 'Butik' : today()}</p>
    <h1 class="page-title">${greeting()}, <em>${esc(firstName(session.user?.name))}</em></h1>
    ${error ? `<p class="alert mt-4">${esc(error)}</p>` : ''}
    <div class="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
      ${stats.map(([label, value], index) => `
        <article class="${['tone-latte', 'tone-blush', 'tone-sage', 'tone-lilac'][index]}">
          <p class="stat-label">${label}</p>
          <p class="stat-value">${value}</p>
        </article>
      `).join('')}
    </div>
    ${summary ? `<section class="card mt-5">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="section-title">Terbaru</h2>
        <a href="/uang" data-nav class="link text-sm">Lihat semua</a>
      </div>
      ${rows.length === 0 ? '<p class="mt-3 text-sm text-muted">Belum ada transaksi bulan ini.</p>' : `<ul class="mt-2 divide-y divide-line">${rows.map((row) => `
        <li class="flex items-center justify-between gap-3 py-3.5 text-sm">
          <span><span class="block">${esc(row.label)}</span><span class="text-muted">${waktu(row.at)}</span></span>
          <span class="shrink-0 font-medium tabular-nums ${row.direction === 'IN' ? 'text-moss' : 'text-clay'}">${row.direction === 'IN' ? '+' : '−'}${rupiah(row.amount)}</span>
        </li>`).join('')}</ul>`}
    </section>` : ''}
    ${session.user?.role !== 'BOUTIQUE' ? '<a href="/barang" data-nav class="btn mt-6">Ke rak barang <span aria-hidden="true">→</span></a>' : ''}
  `
}
