import { api, withQuery } from '../api'
import { bindList, createList, emptyState, pager, searchBox } from '../list'
import { amountValue, esc, localDate, monthStart, rupiah, waktu } from '../format'
import { guard } from '../form'

export function mountMoney(root) {
  const state = {
    from: monthStart(),
    to: localDate(),
    summary: null,
    debts: [],
    error: '',
    toast: '',
    busy: false,
  }
  const feed = createList({
    path: '/api/finance/transactions',
    size: 20,
    params: () => ({ from: state.from, to: state.to }),
    onChange: renderFeed,
  })
  root.innerHTML = `
    <div data-top></div>
    <section data-list-anchor class="mt-8 scroll-mt-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <h2 class="section-title">Riwayat</h2>
        ${searchBox(feed, { placeholder: 'Cari transaksi atau butik…', className: 'w-full sm:w-72' })}
      </div>
      <div data-feed class="mt-3"></div>
    </section>
  `
  const unbind = bindList(root, feed)
  root.addEventListener('submit', (event) => {
    event.preventDefault()
    guard(event.target, () => onSubmit(event))
  })
  load()

  async function load() {
    try {
      state.summary = await api(withQuery('/api/finance/summary', { from: state.from, to: state.to }))
      state.debts = await api('/api/finance/debts')
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    render()
    await feed.reset()
  }

  function renderFeed() {
    const box = root.querySelector('[data-feed]')
    const { items, loaded, loading, error } = feed.state
    box.classList.toggle('is-loading', loading && loaded)
    box.innerHTML = `
      ${error ? `<p class="alert mb-3">${esc(error)}</p>` : ''}
      <ul class="card divide-y divide-line py-1">
        ${!loaded ? '<li class="py-3 text-sm text-muted">Memuat…</li>' : items.length === 0 ? `<li class="py-4 text-center">${emptyState(feed, {
          noun: 'transaksi',
          empty: '<p class="text-sm text-muted">Belum ada transaksi pada periode ini.</p>',
        })}</li>` : items.map((row) => `
          <li class="flex items-start justify-between gap-3 py-3.5 text-sm">
            <span><span class="block">${esc(row.label)}</span><span class="text-muted">${waktu(row.at)}${row.boutiqueName ? ` · ${esc(row.boutiqueName)}` : ''}</span></span>
            <span class="shrink-0 font-medium tabular-nums ${row.direction === 'IN' ? 'text-moss' : 'text-clay'}">${row.direction === 'IN' ? '+' : '−'}${rupiah(row.amount)}</span>
          </li>`).join('')}
      </ul>
      ${loaded ? pager(feed, { noun: 'transaksi' }) : ''}`
  }

  function render() {
    const summary = state.summary
    root.querySelector('[data-top]').innerHTML = `
      <p class="eyebrow">Kas</p>
      <h1 class="page-title">Uang</h1>
      <form class="card mt-5 flex flex-wrap items-end gap-2" data-form="range">
        <label class="min-w-36 flex-1 text-sm">Dari<input class="field mt-1" type="date" name="from" value="${state.from}" /></label>
        <label class="min-w-36 flex-1 text-sm">Sampai<input class="field mt-1" type="date" name="to" value="${state.to}" /></label>
        <button class="btn" type="submit">Lihat</button>
      </form>
      ${state.error ? `<p class="alert mt-3">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="toast mt-3">${esc(state.toast)}</p>` : ''}
      ${summary ? `<div class="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        ${stat('Masuk', summary.cashIn, true)}
        ${stat('Keluar', summary.cashOut)}
        ${stat('Laba', summary.profit)}
        ${stat('Kas', summary.cashBalance)}
      </div>
      <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        ${stat('Hak butik', summary.boutiqueShare)}
        ${stat('Ganti rugi', summary.damageCost)}
        ${stat('Pengeluaran', summary.expensesOut)}
      </div>` : ''}
      <div class="mt-5 grid gap-3 lg:grid-cols-2">
        <form class="card" data-form="expense">
          <h2 class="section-title">Pengeluaran</h2>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <input class="field" name="amount" inputmode="numeric" data-money placeholder="Nominal" required />
            <input class="field" name="category" placeholder="Ongkir, plastik, iklan" value="Ongkir" required />
            <input class="field" name="spentOn" type="date" value="${localDate()}" max="${localDate()}" required />
            <input class="field" name="note" placeholder="Catatan" />
          </div>
          <label class="btn-ghost mt-3">Foto nota
            <input class="hidden" name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
          </label>
          <button class="btn mt-4" type="submit">Simpan</button>
        </form>
        <form class="card" data-form="pay">
          <h2 class="section-title">Bayar butik</h2>
          <select class="field mt-3" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.debts.map((debt) => `<option value="${debt.boutiqueId}">${esc(debt.name)} · hutang ${rupiah(debt.debt)}</option>`).join('')}
          </select>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <input class="field" name="amount" inputmode="numeric" data-money placeholder="Nominal" required />
            <input class="field" name="paidOn" type="date" value="${localDate()}" max="${localDate()}" required />
          </div>
          <input class="field mt-2" name="note" placeholder="Catatan" />
          <button class="btn mt-4" type="submit">Bayar</button>
        </form>
      </div>
    `
  }

  function stat(label, value, dark) {
    return `<article class="${dark ? 'card-feature' : 'card'}">
      <p class="stat-label">${label}</p>
      <p class="stat-value text-[1.6rem]">${rupiah(value)}</p>
    </article>`
  }

  async function onSubmit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    state.error = ''
    state.toast = ''
    try {
      if (form.dataset.form === 'range') {
        state.from = data.get('from')
        state.to = data.get('to')
        await load()
        return
      }
      if (form.dataset.form === 'expense') {
        const body = new FormData()
        body.append('amount', amountValue(data.get('amount')))
        ;['category', 'spentOn'].forEach((key) => body.append(key, data.get(key)))
        if (data.get('note')) body.append('note', data.get('note'))
        const photo = data.get('photo')
        if (photo instanceof File && photo.size) body.append('photo', photo)
        await api('/api/finance/expenses', { method: 'POST', body })
        state.toast = 'Pengeluaran tersimpan.'
      }
      if (form.dataset.form === 'pay') {
        await api('/api/finance/payments', {
          method: 'POST',
          body: JSON.stringify({
            boutiqueId: data.get('boutiqueId'),
            amount: amountValue(data.get('amount')),
            note: data.get('note'),
            paidOn: data.get('paidOn'),
          }),
        })
        state.toast = 'Pembayaran tersimpan.'
      }
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }

  return unbind
}
