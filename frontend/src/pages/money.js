import { api, withQuery } from '../api'
import { esc, localDate, monthStart, plainAmount, rupiah, waktu } from '../format'

function daysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return localDate(date)
}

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
    expenseFile: null,
    expensePreview: '',
    selectedBoutiqueId: '',
  }

  root.addEventListener('submit', onSubmit)
  root.addEventListener('click', onClick)
  root.addEventListener('change', onChange)
  load()

  async function load() {
    try {
      state.summary = await api(withQuery('/api/finance/summary', { from: state.from, to: state.to }))
      state.rows = await api(withQuery('/api/finance/transactions', { from: state.from, to: state.to }))
      state.debts = await api('/api/finance/debts')
      if (state.selectedBoutiqueId && !state.debts.some((d) => d.boutiqueId === state.selectedBoutiqueId)) {
        state.selectedBoutiqueId = ''
      }
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    render()
  }

  function activePreset() {
    const today = localDate()
    if (state.to !== today) return ''
    if (state.from === today) return 'today'
    if (state.from === daysAgo(6)) return '7d'
    if (state.from === monthStart()) return 'month'
    return ''
  }

  function selectedDebt() {
    return state.debts.find((d) => d.boutiqueId === state.selectedBoutiqueId) || null
  }

  function render() {
    const summary = state.summary
    const preset = activePreset()
    const debt = selectedDebt()
    root.innerHTML = `
      <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Kas</p>
      <h1 class="font-serif text-4xl">Uang</h1>
      <div class="mt-4 flex flex-wrap gap-2">
        <button class="chip" type="button" data-preset="today" aria-pressed="${preset === 'today'}">Hari ini</button>
        <button class="chip" type="button" data-preset="7d" aria-pressed="${preset === '7d'}">7 hari terakhir</button>
        <button class="chip" type="button" data-preset="month" aria-pressed="${preset === 'month'}">Bulan ini</button>
      </div>
      <form class="mt-2 flex flex-wrap items-end gap-2" data-form="range">
        <label class="text-sm">Dari<input class="field mt-1" type="date" name="from" value="${state.from}" /></label>
        <label class="text-sm">Sampai<input class="field mt-1" type="date" name="to" value="${state.to}" /></label>
        <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Lihat</button>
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
          <label class="btn-ghost mt-3">
            ${state.expenseFile ? 'Ganti foto nota' : 'Foto nota'}
            <input class="hidden" data-expense-file name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
          </label>
          ${state.expensePreview ? `
            <div class="mt-2 flex items-center gap-2.5 rounded-xl border border-line bg-paper p-2">
              <img src="${state.expensePreview}" alt="Preview foto nota" class="h-12 w-12 shrink-0 rounded-lg object-cover" />
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-medium text-ink">${esc(state.expenseFile?.name || 'Nota terpilih')}</p>
                <button class="mt-0.5 text-xs text-rose-700 underline" type="button" data-clear-expense-photo>Hapus foto</button>
              </div>
            </div>
          ` : ''}
          <button class="btn mt-4" type="submit" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Menyimpan...' : 'Simpan'}</button>
        </form>
        <form class="rounded-[1.3rem] bg-card p-4" data-form="pay">
          <h2 class="font-serif text-2xl">Bayar butik</h2>
          <select class="field mt-3" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.debts.map((row) => `<option value="${row.boutiqueId}" ${state.selectedBoutiqueId === row.boutiqueId ? 'selected' : ''}>${esc(row.name)} · hutang ${rupiah(row.debt)}</option>`).join('')}
          </select>
          ${debt ? `
            <div class="mt-2 flex items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs">
              <span class="text-ink/70">Sisa hutang: <strong class="font-medium text-ink">${rupiah(debt.debt)}</strong></span>
              ${Number(debt.debt) > 0 ? '<button class="font-medium text-moss underline" type="button" data-fill-debt>Isi lunas</button>' : ''}
            </div>
          ` : ''}
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <input class="field" name="amount" inputmode="decimal" placeholder="Nominal" value="${debt && Number(debt.debt) > 0 ? plainAmount(debt.debt) : ''}" required />
            <input class="field" name="paidOn" type="date" value="${localDate()}" required />
          </div>
          <input class="field mt-2" name="note" placeholder="Catatan" />
          <button class="btn mt-4" type="submit" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Memproses...' : 'Bayar'}</button>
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

  async function onClick(event) {
    const preset = event.target.closest('[data-preset]')
    if (preset) {
      const today = localDate()
      if (preset.dataset.preset === 'today') {
        state.from = today
        state.to = today
      } else if (preset.dataset.preset === '7d') {
        state.from = daysAgo(6)
        state.to = today
      } else if (preset.dataset.preset === 'month') {
        state.from = monthStart()
        state.to = today
      }
      await load()
      return
    }
    if (event.target.closest('[data-fill-debt]')) {
      const debt = selectedDebt()
      const input = root.querySelector('[data-form="pay"] [name="amount"]')
      if (debt && input) {
        input.value = plainAmount(debt.debt)
        input.focus()
      }
      return
    }
    if (event.target.closest('[data-clear-expense-photo]')) {
      const draft = readExpense()
      clearExpensePhoto()
      render()
      fillExpense(draft)
    }
  }

  function onChange(event) {
    if (event.target.name === 'boutiqueId' && event.target.closest('[data-form="pay"]')) {
      const expenseDraft = readExpense()
      const payNote = root.querySelector('[data-form="pay"] [name="note"]')?.value || ''
      const paidOn = root.querySelector('[data-form="pay"] [name="paidOn"]')?.value || localDate()
      state.selectedBoutiqueId = event.target.value
      render()
      fillExpense(expenseDraft)
      const payForm = root.querySelector('[data-form="pay"]')
      if (payForm) {
        if (payForm.elements.note) payForm.elements.note.value = payNote
        if (payForm.elements.paidOn) payForm.elements.paidOn.value = paidOn
      }
      return
    }
    if (event.target.dataset.expenseFile !== undefined) {
      const file = event.target.files?.[0]
      if (!file) return
      const draft = readExpense()
      clearExpensePhoto()
      state.expenseFile = file
      state.expensePreview = URL.createObjectURL(file)
      render()
      fillExpense(draft)
    }
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (state.busy) return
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
        state.busy = true
        render()
        const body = new FormData()
        ;['amount', 'category', 'spentOn'].forEach((key) => body.append(key, data.get(key)))
        if (data.get('note')) body.append('note', data.get('note'))
        if (state.expenseFile) body.append('photo', state.expenseFile)
        await api('/api/finance/expenses', { method: 'POST', body })
        clearExpensePhoto()
        state.toast = 'Pengeluaran tersimpan.'
      }
      if (form.dataset.form === 'pay') {
        state.busy = true
        render()
        await api('/api/finance/payments', {
          method: 'POST',
          body: JSON.stringify({
            boutiqueId: data.get('boutiqueId'),
            amount: data.get('amount'),
            note: data.get('note'),
            paidOn: data.get('paidOn'),
          }),
        })
        state.selectedBoutiqueId = ''
        state.toast = 'Pembayaran tersimpan.'
      }
      state.busy = false
      await load()
    } catch (err) {
      state.busy = false
      state.error = err.message
      render()
    }
  }

  function readExpense() {
    const form = root.querySelector('[data-form="expense"]')
    if (!form) return {}
    return {
      amount: form.elements.amount?.value || '',
      category: form.elements.category?.value || '',
      spentOn: form.elements.spentOn?.value || localDate(),
      note: form.elements.note?.value || '',
    }
  }

  function fillExpense(draft) {
    const form = root.querySelector('[data-form="expense"]')
    if (!form) return
    ;['amount', 'category', 'spentOn', 'note'].forEach((key) => {
      if (draft[key] !== undefined && form.elements[key]) form.elements[key].value = draft[key]
    })
  }

  function clearExpensePhoto() {
    if (state.expensePreview) URL.revokeObjectURL(state.expensePreview)
    state.expenseFile = null
    state.expensePreview = ''
  }

  return () => {
    clearExpensePhoto()
    root.replaceChildren()
  }
}
