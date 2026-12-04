import { api } from '../api'
import { esc } from '../format'
import { guard } from '../form'
import { bindList, createList, emptyState, pager, searchBox } from '../list'

export function mountBoutiques(root) {
  const state = {
    error: '',
    toast: '',
    type: 'FIXED_COST',
    accountFor: '',
    editingId: '',
    editType: 'FIXED_COST',
    resettingUserId: '',
  }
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
    if (event.target.name !== 'settlementType') return
    if (event.target.closest('[data-form="create"]')) {
      state.type = event.target.value
      renderForm()
    } else if (event.target.closest('[data-form="edit"]')) {
      const form = event.target.closest('form')
      const draft = Object.fromEntries(new FormData(form))
      state.editType = event.target.value
      renderList()
      const fresh = root.querySelector('[data-form="edit"]')
      Object.entries(draft).forEach(([key, value]) => {
        if (fresh?.elements[key] && key !== 'settlementType') fresh.elements[key].value = value
      })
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
    const editing = state.editingId === boutique.id
    const resetting = account && state.resettingUserId === account.userId
    return `<article class="card">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-serif text-2xl leading-tight">${esc(boutique.name)}</h3>
          <p class="text-sm text-muted">${boutique.settlementType === 'FIXED_COST' ? 'Harga modal tetap' : `Bagi hasil ${esc(boutique.sharePercent)}%`}${boutique.phone ? ` · ${esc(boutique.phone)}` : ''}</p>
          ${boutique.notes ? `<p class="mt-1 text-xs text-muted">${esc(boutique.notes)}</p>` : ''}
          ${boutique.active ? '' : '<p class="mt-2 inline-block bg-blush px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-clay">Nonaktif</p>'}
        </div>
        <div class="flex shrink-0 gap-2">
          <button class="btn-ghost" type="button" data-edit="${boutique.id}">${editing ? 'Tutup' : 'Edit'}</button>
          <button class="btn-ghost" type="button" data-toggle="${boutique.id}">${boutique.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        </div>
      </div>
      ${editing ? editForm(boutique) : ''}
      ${account
        ? `<div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
            <p class="text-muted">Akun <span class="text-ink">${esc(account.username)}</span>${account.active ? '' : ' (nonaktif)'}</p>
            <button class="link text-xs" type="button" data-reset-user="${account.userId}">${resetting ? 'Batal reset' : 'Reset sandi'}</button>
          </div>
          ${resetting ? `<form class="mt-2 flex flex-wrap gap-2" data-form="reset" data-id="${account.userId}">
            <input class="field flex-1" name="password" type="password" placeholder="Kata sandi baru (min. 8 karakter)" minlength="8" required />
            <button class="btn" type="submit">Simpan sandi</button>
          </form>` : ''}`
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

  function editForm(boutique) {
    return `<form class="mt-4 grid gap-2 border-t border-line pt-4 md:grid-cols-2" data-form="edit" data-id="${boutique.id}">
      <input class="field" name="name" value="${esc(boutique.name)}" placeholder="Nama butik" required />
      <input class="field" name="phone" value="${esc(boutique.phone || '')}" placeholder="Telepon" />
      <select class="field" name="settlementType">
        <option value="FIXED_COST" ${state.editType === 'FIXED_COST' ? 'selected' : ''}>Harga modal tetap</option>
        <option value="REVENUE_SPLIT" ${state.editType === 'REVENUE_SPLIT' ? 'selected' : ''}>Bagi hasil</option>
      </select>
      ${state.editType === 'REVENUE_SPLIT' ? `<input class="field" name="sharePercent" inputmode="decimal" value="${esc(boutique.sharePercent ?? '')}" placeholder="Persen untuk butik" required />` : ''}
      <input class="field md:col-span-2" name="notes" value="${esc(boutique.notes || '')}" placeholder="Catatan" />
      <div class="flex gap-2 md:col-span-2">
        <button class="btn" type="submit">Simpan perubahan</button>
        <button class="btn-ghost" type="button" data-cancel-edit>Batal</button>
      </div>
    </form>`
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
      if (form.dataset.form === 'edit') {
        const current = list.state.items.find((row) => row.id === form.dataset.id)
        await api(`/api/boutiques/${form.dataset.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: data.name,
            phone: data.phone,
            settlementType: data.settlementType,
            sharePercent: data.settlementType === 'REVENUE_SPLIT' ? data.sharePercent : null,
            notes: data.notes,
            active: current?.active ?? true,
          }),
        })
        state.editingId = ''
        state.toast = 'Data butik diperbarui.'
      }
      if (form.dataset.form === 'reset') {
        await api(`/api/users/${form.dataset.id}/password`, {
          method: 'PATCH',
          body: JSON.stringify({ password: data.password }),
        })
        state.resettingUserId = ''
        state.toast = 'Kata sandi akun butik diperbarui.'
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
    const edit = event.target.closest('[data-edit]')
    if (edit) {
      const id = edit.dataset.edit
      state.editingId = state.editingId === id ? '' : id
      state.editType = list.state.items.find((row) => row.id === id)?.settlementType || 'FIXED_COST'
      renderList()
      return
    }
    if (event.target.closest('[data-cancel-edit]')) {
      state.editingId = ''
      renderList()
      return
    }
    const reset = event.target.closest('[data-reset-user]')
    if (reset) {
      state.resettingUserId = state.resettingUserId === reset.dataset.resetUser ? '' : reset.dataset.resetUser
      renderList()
      return
    }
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
