import { api, withQuery } from '../api'
import { bindList, createList, emptyState, pager, searchBox } from '../list'
import { amountValue, esc, localDate, monthStart, plainAmount, rupiah, waktu } from '../format'
import { guard } from '../form'

function daysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return localDate(date)
}

const PRESETS = [
  { id: 'today', label: 'Hari ini', from: () => localDate() },
  { id: '7d', label: '7 hari terakhir', from: () => daysAgo(6) },
  { id: 'month', label: 'Bulan ini', from: () => monthStart() },
]

export function mountMoney(root) {
  const state = {
    from: monthStart(),
    to: localDate(),
    summary: null,
    debts: [],
    error: '',
    toast: '',
    busy: false,
    expenseFile: null,
    expensePreview: '',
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
  root.addEventListener('click', onClick)
  root.addEventListener('change', onChange)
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
      <div class="mt-5 flex flex-wrap gap-2">
        ${PRESETS.map((preset) => `<button class="chip" type="button" data-preset="${preset.id}" aria-pressed="${state.to === localDate() && state.from === preset.from()}">${preset.label}</button>`).join('')}
      </div>
      <form class="card mt-3 flex flex-wrap items-end gap-2" data-form="range">
        <label class="min-w-36 flex-1 text-sm">Dari<input class="field mt-1" type="date" name="from" value="${state.from}" /></label>
        <label class="min-w-36 flex-1 text-sm">Sampai<input class="field mt-1" type="date" name="to" value="${state.to}" /></label>
        <button class="btn" type="submit">Lihat</button>
      </form>
      ${state.error ? `<p class="alert mt-3">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="toast mt-3">${esc(state.toast)}</p>` : ''}
      ${summary ? `<div class="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        ${stat('Masuk', summary.cashIn, 'tone-blush')}
        ${stat('Keluar', summary.cashOut, 'tone-lilac')}
        ${stat('Laba', summary.profit, 'tone-sage')}
        ${stat('Kas', summary.cashBalance, 'tone-latte')}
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
          <label class="btn-ghost mt-3"><span data-expense-label>Foto nota</span>
            <input class="hidden" data-expense-file type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
          </label>
          <div data-expense-preview></div>
          <button class="btn mt-4" type="submit">Simpan</button>
        </form>
        <form class="card" data-form="pay">
          <h2 class="section-title">Bayar butik</h2>
          <select class="field mt-3" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.debts.map((debt) => `<option value="${debt.boutiqueId}">${esc(debt.name)} · hutang ${rupiah(debt.debt)}</option>`).join('')}
          </select>
          <div data-debt-hint></div>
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

  function debtOf(id) {
    return state.debts.find((row) => row.boutiqueId === id) || null
  }

  function renderDebtHint(form) {
    const debt = debtOf(form.elements.boutiqueId.value)
    form.querySelector('[data-debt-hint]').innerHTML = debt
      ? `<div class="mt-2 flex items-center justify-between gap-2 rounded-[0.25rem] bg-blush/60 px-3.5 py-2 text-xs">
          <span class="text-muted">Sisa hutang <strong class="font-medium text-ink">${rupiah(debt.debt)}</strong>${Number(debt.credit) > 0 ? ` · lebih bayar ${rupiah(debt.credit)}` : ''}</span>
          ${Number(debt.debt) > 0 ? '<button class="link font-medium" type="button" data-fill-debt>Isi lunas</button>' : ''}
        </div>`
      : ''
  }

  function renderExpensePhoto() {
    root.querySelector('[data-expense-label]').textContent = state.expenseFile ? 'Ganti foto nota' : 'Foto nota'
    root.querySelector('[data-expense-preview]').innerHTML = state.expensePreview
      ? `<div class="mt-2 flex items-center gap-2.5 rounded-[0.25rem] bg-blush/60 p-2">
          <img src="${state.expensePreview}" alt="Foto nota" class="size-12 shrink-0 rounded-[0.2rem] object-cover" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-medium">${esc(state.expenseFile?.name || 'Nota terpilih')}</p>
            <button class="link text-xs" type="button" data-clear-expense-photo>Hapus foto</button>
          </div>
        </div>`
      : ''
  }

  function clearExpensePhoto() {
    if (state.expensePreview) URL.revokeObjectURL(state.expensePreview)
    state.expenseFile = null
    state.expensePreview = ''
  }

  async function onClick(event) {
    const preset = event.target.closest('[data-preset]')
    if (preset) {
      state.from = PRESETS.find((row) => row.id === preset.dataset.preset).from()
      state.to = localDate()
      await load()
      return
    }
    if (event.target.closest('[data-fill-debt]')) {
      const form = event.target.closest('form')
      const debt = debtOf(form.elements.boutiqueId.value)
      if (debt) {
        form.elements.amount.value = plainAmount(debt.debt)
        form.elements.amount.focus()
      }
      return
    }
    if (event.target.closest('[data-clear-expense-photo]')) {
      clearExpensePhoto()
      renderExpensePhoto()
    }
  }

  function onChange(event) {
    const form = event.target.closest('form')
    if (event.target.name === 'boutiqueId' && form?.dataset.form === 'pay') {
      renderDebtHint(form)
      const debt = debtOf(event.target.value)
      if (debt && Number(debt.debt) > 0 && !form.elements.amount.value) form.elements.amount.value = plainAmount(debt.debt)
      return
    }
    if (event.target.matches('[data-expense-file]')) {
      const file = event.target.files?.[0]
      if (!file) return
      clearExpensePhoto()
      state.expenseFile = file
      state.expensePreview = URL.createObjectURL(file)
      renderExpensePhoto()
    }
  }

  function stat(label, value, tone = 'card') {
    return `<article class="${tone}">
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
        if (state.expenseFile) body.append('photo', state.expenseFile)
        await api('/api/finance/expenses', { method: 'POST', body })
        clearExpensePhoto()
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

  return () => {
    unbind()
    clearExpensePhoto()
  }
}
