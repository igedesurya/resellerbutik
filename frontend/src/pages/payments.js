import { api } from '../api'
import { esc, rupiah, waktu } from '../format'
import { bindList, createList, pager } from '../list'

export async function mountPayments(root) {
  const open = createList({ path: '/api/portal/payables', size: 10, onChange: () => renderSection('open') })
  const paid = createList({ path: '/api/portal/payments', size: 10, onChange: () => renderSection('paid') })

  let summary = null
  let error = ''
  try {
    summary = await api('/api/portal/summary')
  } catch (err) {
    error = err.message
  }

  root.innerHTML = `
    <p class="eyebrow">Hak butik</p>
    <h1 class="page-title">Pembayaran</h1>
    ${summary ? `<p class="mt-1 text-sm text-muted">${esc(summary.boutiqueName)}</p>` : ''}
    ${error ? `<p class="alert mt-3">${esc(error)}</p>` : ''}
    ${summary ? `<div class="mt-5 grid grid-cols-2 gap-3">
      <article class="card-feature"><p class="stat-label">Sisa hutang</p><p class="stat-value">${rupiah(summary.debt)}</p></article>
      <article class="card"><p class="stat-label">Lebih bayar</p><p class="stat-value">${rupiah(summary.credit)}</p></article>
    </div>` : ''}
    <section data-list-anchor class="card mt-4 scroll-mt-6">
      <h2 class="section-title">Hutang terbuka</h2>
      <div data-section="open"></div>
    </section>
    <section data-list-anchor class="card mt-3 scroll-mt-6">
      <h2 class="section-title">Sudah dibayar</h2>
      <div data-section="paid"></div>
    </section>
  `
  const unbindOpen = bindList(root, open, 'open')
  const unbindPaid = bindList(root, paid, 'paid')
  open.load()
  paid.load()

  function renderSection(name) {
    const list = name === 'open' ? open : paid
    const box = root.querySelector(`[data-section="${name}"]`)
    if (!box) return
    const { items, loaded, loading, error: listError } = list.state
    box.classList.toggle('is-loading', loading && loaded)
    if (!loaded) {
      box.innerHTML = '<p class="mt-3 text-sm text-muted">Memuat…</p>'
      return
    }
    const rows = name === 'open'
      ? items.map((row) => `<li class="flex justify-between gap-3 py-3"><span>${esc(row.itemName)} · ${row.source === 'DAMAGE' ? 'Rusak' : 'Laku'}</span><span class="tabular-nums">${rupiah(row.remaining)}</span></li>`)
      : items.map((row) => `<li class="flex justify-between gap-3 py-3"><span>${waktu(row.paidAt)}</span><span class="tabular-nums">${rupiah(row.amount)}</span></li>`)
    box.innerHTML = `
      ${listError ? `<p class="alert mt-3">${esc(listError)}</p>` : ''}
      ${items.length === 0
        ? `<p class="mt-3 text-sm text-muted">${name === 'open' ? 'Tidak ada hutang terbuka.' : 'Belum ada pembayaran.'}</p>`
        : `<ul class="mt-2 divide-y divide-line text-sm">${rows.join('')}</ul>${pager(list, { name, noun: name === 'open' ? 'hutang' : 'pembayaran' })}`}`
  }

  return () => {
    unbindOpen()
    unbindPaid()
  }
}
