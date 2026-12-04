import { api } from '../api'
import { esc } from '../format'
import { guard } from '../form'
import { bindList, createList, emptyState, pager, searchBox } from '../list'

export function mountBoutiques(root) {
  const state = { error: '', toast: '', type: 'FIXED_COST', accountFor: '' }
  const list = createList({ path: '/api/boutiques', size: 12, onChange: renderList })

  root.innerHTML = `
    <p class="eyebrow">Mitra</p>
    <h1 class="page-title">Butik</h1>
    <p class="mt-2 max-w-xl text-sm text-muted">Satu cara hitung per butik: harga modal tetap, atau bagi hasil.</p>
    <div data-msgs></div>
    <form class="card mt-5" data-form="create"></form>
    <section data-list-anchor class="mt-8 scroll-mt-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <h2 class="section-title">Daftar butik</h2>
        ${searchBox(list, { placeholder: 'Cari nama atau telepon…', className: 'w-full sm:w-72' })}
      </div>
      <div data-results class="mt-3"></div>
    </section>
  `
  const unbind = bindList(root, list)
  root.addEventListener('submit', (event) => {
    event.preventDefault()
    guard(event.target, () => onSubmit(event))
  })
  root.addEventListener('click', onClick)
  root.addEventListener('change', (event) => {
    if (event.target.name === 'settlementType') {
      state.type = event.target.value
      renderForm()
    }
  })
  renderForm()
  renderMsgs()
  list.load()

  function renderMsgs() {
    const error = state.error || list.state.error
    root.querySelector('[data-msgs]').innerHTML = `
      ${error ? `<p class="alert mt-3">${esc(error)}</p>` : ''}
      ${state.toast ? `<p class="toast mt-3">${esc(state.toast)}</p>` : ''}`
  }

  function renderForm() {
    const form = root.querySelector('[data-form="create"]')
    const draft = Object.fromEntries(new FormData(form))
    form.innerHTML = `
      <h2 class="section-title">Butik baru</h2>
      <div class="mt-3 grid gap-2 md:grid-cols-2">
        <input class="field" name="name" placeholder="Nama butik" required value="${esc(draft.name)}" />
        <input class="field" name="phone" placeholder="Telepon" value="${esc(draft.phone)}" />
        <select class="field" name="settlementType">
          <option value="FIXED_COST" ${state.type === 'FIXED_COST' ? 'selected' : ''}>Harga modal tetap</option>
          <option value="REVENUE_SPLIT" ${state.type === 'REVENUE_SPLIT' ? 'selected' : ''}>Bagi hasil</option>
        </select>
        ${state.type === 'REVENUE_SPLIT' ? `<input class="field" name="sharePercent" inputmode="decimal" placeholder="Persen untuk butik, contoh 70" required value="${esc(draft.sharePercent)}" />` : ''}
        <input class="field md:col-span-2" name="notes" placeholder="Catatan" value="${esc(draft.notes)}" />
      </div>
      <button class="btn mt-4" type="submit">Simpan butik</button>`
  }

  function renderList() {
    renderMsgs()
    const box = root.querySelector('[data-results]')
    const { items, loaded, loading } = list.state
    box.classList.toggle('is-loading', loading && loaded)
    if (!loaded) {
      box.innerHTML = '<p class="text-sm text-muted">Memuat…</p>'
      return
    }
    box.innerHTML = items.length === 0
      ? `<div class="card py-10 text-center">${emptyState(list, {
          noun: 'butik',
          empty: '<p class="text-sm text-muted">Belum ada butik.</p>',
        })}</div>`
      : `<div class="grid gap-3">${items.map(row).join('')}</div>${pager(list, { noun: 'butik' })}`
  }

  function row(boutique) {
    const account = boutique.account
    return `<article class="card">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-serif text-2xl leading-tight">${esc(boutique.name)}</h3>
          <p class="text-sm text-muted">${boutique.settlementType === 'FIXED_COST' ? 'Harga modal tetap' : `Bagi hasil ${esc(boutique.sharePercent)}%`}${boutique.phone ? ` · ${esc(boutique.phone)}` : ''}</p>
          ${boutique.active ? '' : '<p class="mt-2 inline-block rounded-full bg-blush px-2.5 py-0.5 text-xs text-clay">Nonaktif</p>'}
        </div>
        <button class="btn-ghost shrink-0" type="button" data-toggle="${boutique.id}">${boutique.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
      </div>
      ${account
        ? `<p class="mt-3 text-sm text-muted">Akun <span class="text-ink">${esc(account.username)}</span>${account.active ? '' : ' (nonaktif)'}</p>`
        : state.accountFor === boutique.id
          ? `<form class="mt-4 grid gap-2 border-t border-line pt-4 md:grid-cols-4" data-form="account" data-id="${boutique.id}">
              <input class="field" name="name" placeholder="Nama akun" required />
              <input class="field" name="username" placeholder="Nama pengguna" required />
              <input class="field" name="password" type="password" placeholder="Kata sandi" required />
              <button class="btn" type="submit">Buat akun</button>
            </form>`
          : `<button class="link mt-3 text-sm" type="button" data-open-account="${boutique.id}">+ Buat akun login butik</button>`}
    </article>`
  }

  async function onSubmit(event) {
    event.preventDefault()
    const form = event.target
    const data = Object.fromEntries(new FormData(form))
    state.error = ''
    state.toast = ''
    try {
      if (form.dataset.form === 'create') {
        await api('/api/boutiques', {
          method: 'POST',
          body: JSON.stringify({
            name: data.name,
            phone: data.phone,
            settlementType: data.settlementType,
            sharePercent: data.settlementType === 'REVENUE_SPLIT' ? data.sharePercent : null,
            notes: data.notes,
          }),
        })
        state.type = 'FIXED_COST'
        form.reset()
        renderForm()
        state.toast = 'Butik tersimpan.'
      }
      if (form.dataset.form === 'account') {
        await api(`/api/boutiques/${form.dataset.id}/users`, {
          method: 'POST',
          body: JSON.stringify(data),
        })
        state.accountFor = ''
        state.toast = 'Akun butik dibuat.'
      }
      await list.refresh()
    } catch (err) {
      state.error = err.message
      renderMsgs()
    }
  }

  async function onClick(event) {
    const open = event.target.closest('[data-open-account]')
    if (open) {
      state.accountFor = open.dataset.openAccount
      renderList()
      return
    }
    const button = event.target.closest('[data-toggle]')
    if (!button) return
    const boutique = list.state.items.find((item) => item.id === button.dataset.toggle)
    if (!boutique) return
    try {
      await api(`/api/boutiques/${boutique.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: boutique.name,
          phone: boutique.phone,
          settlementType: boutique.settlementType,
          sharePercent: boutique.sharePercent,
          notes: boutique.notes,
          active: !boutique.active,
        }),
      })
      await list.refresh()
    } catch (err) {
      state.error = err.message
      renderMsgs()
    }
  }

  return unbind
}
