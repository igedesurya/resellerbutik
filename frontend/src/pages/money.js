import { api, withQuery } from '../api'
import { esc, localDate, monthStart, rupiah, waktu } from '../format'

export function mountMoney(root) {
  const state = {
    from: monthStart(),
    to: localDate(),
    summary: null,
    rows: [],
    debts: [],
    error: '',
    toast: '',
    busy: false,
  }
  root.addEventListener('submit', onSubmit)
  load()

  async function load() {
    try {
      state.summary = await api(withQuery('/api/finance/summary', { from: state.from, to: state.to }))
      state.rows = await api(withQuery('/api/finance/transactions', { from: state.from, to: state.to }))
      state.debts = await api('/api/finance/debts')
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    render()
  }

  function render() {
    const summary = state.summary
    root.innerHTML = `
      <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Kas</p>
      <h1 class="font-serif text-4xl">Uang</h1>
      <form class="mt-4 flex flex-wrap items-end gap-2" data-form="range">
        <label class="text-sm">Dari<input class="field mt-1" type="date" name="from" value="${state.from}" /></label>
        <label class="text-sm">Sampai<input class="field mt-1" type="date" name="to" value="${state.to}" /></label>
        <button class="btn" type="submit">Lihat</button>
      </form>
      ${state.error ? `<p class="mt-3 text-sm text-rose-700">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="mt-3 text-sm text-moss">${esc(state.toast)}</p>` : ''}
      ${summary ? `<div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        ${stat('Masuk', summary.cashIn, true)}
        ${stat('Keluar', summary.cashOut)}
        ${stat('Laba', summary.profit)}
        ${stat('Kas', summary.cashBalance)}
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-3">
        ${stat('Hak butik', summary.boutiqueShare)}
        ${stat('Ganti rugi', summary.damageCost)}
        ${stat('Pengeluaran', summary.expensesOut)}
      </div>` : ''}
      <div class="mt-5 grid gap-3 lg:grid-cols-2">
        <form class="rounded-[1.3rem] bg-card p-4" data-form="expense">
          <h2 class="font-serif text-2xl">Pengeluaran</h2>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <input class="field" name="amount" inputmode="decimal" placeholder="Nominal" required />
            <input class="field" name="category" placeholder="Ongkir, plastik, iklan" value="Ongkir" required />
            <input class="field" name="spentOn" type="date" value="${localDate()}" required />
            <input class="field" name="note" placeholder="Catatan" />
          </div>
          <label class="btn-ghost mt-3">Foto nota
            <input class="hidden" name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
          </label>
          <button class="btn mt-4" type="submit">Simpan</button>
        </form>
        <form class="rounded-[1.3rem] bg-card p-4" data-form="pay">
          <h2 class="font-serif text-2xl">Bayar butik</h2>
          <select class="field mt-3" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.debts.map((debt) => `<option value="${debt.boutiqueId}">${esc(debt.name)} · hutang ${rupiah(debt.debt)}</option>`).join('')}
          </select>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <input class="field" name="amount" inputmode="decimal" placeholder="Nominal" required />
            <input class="field" name="paidOn" type="date" value="${localDate()}" required />
          </div>
          <input class="field mt-2" name="note" placeholder="Catatan" />
          <button class="btn mt-4" type="submit">Bayar</button>
        </form>
      </div>
      <ul class="mt-5 grid gap-2">
        ${state.rows.length === 0 ? '<li class="rounded-[1.3rem] bg-card p-4 text-sm text-stone-500">Belum ada transaksi pada periode ini.</li>' : state.rows.map((row) => `
          <li class="flex items-start justify-between gap-3 rounded-[1.2rem] bg-card px-4 py-3 text-sm">
            <span><span class="block">${esc(row.label)}</span><span class="text-stone-500">${waktu(row.at)}${row.boutiqueName ? ` · ${esc(row.boutiqueName)}` : ''}</span></span>
            <span class="${row.direction === 'IN' ? 'text-moss' : 'text-clay'}">${row.direction === 'IN' ? '+' : '−'}${rupiah(row.amount)}</span>
          </li>`).join('')}
      </ul>
    `
  }

  function stat(label, value, dark) {
    return `<article class="${dark ? 'bg-ink text-stone-100' : 'bg-card'} rounded-[1.2rem] p-4">
      <p class="text-sm ${dark ? 'text-stone-400' : 'text-stone-500'}">${label}</p>
      <p class="mt-2 font-serif text-2xl">${rupiah(value)}</p>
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
        ;['amount', 'category', 'spentOn'].forEach((key) => body.append(key, data.get(key)))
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
            amount: data.get('amount'),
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
}
