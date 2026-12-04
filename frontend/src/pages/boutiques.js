import { api } from '../api'
import { esc } from '../format'

export function mountBoutiques(root) {
  const state = {
    boutiques: [],
    users: [],
    loading: true,
    busy: false,
    error: '',
    toast: '',
    type: 'FIXED_COST',
    editingId: '',
    editType: 'FIXED_COST',
    resettingUserId: '',
  }

  root.addEventListener('submit', onSubmit)
  root.addEventListener('click', onClick)
  root.addEventListener('change', (event) => {
    if (event.target.name === 'settlementType') {
      if (event.target.closest('[data-form="create"]')) {
        state.type = event.target.value
        render()
      } else if (event.target.closest('[data-form="edit"]')) {
        state.editType = event.target.value
        render()
      }
    }
  })
  load()

  async function load() {
    try {
      state.boutiques = await api('/api/boutiques')
      state.users = await api('/api/users')
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    state.loading = false
    render()
  }

  function accountOf(id) {
    return state.users.find((user) => user.role === 'BOUTIQUE' && user.boutiqueId === id)
  }

  function render() {
    root.innerHTML = `
      <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Mitra</p>
      <h1 class="font-serif text-4xl">Butik</h1>
      <p class="mt-2 max-w-xl text-sm text-stone-500">Satu cara hitung per butik: harga modal tetap, atau bagi hasil.</p>
      ${state.error ? `<p class="mt-3 text-sm text-rose-700">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="mt-3 text-sm text-moss">${esc(state.toast)}</p>` : ''}
      <form class="mt-5 rounded-[1.3rem] bg-card p-4" data-form="create">
        <div class="grid gap-2 md:grid-cols-2">
          <input class="field" name="name" placeholder="Nama butik" required />
          <input class="field" name="phone" placeholder="Telepon" />
          <select class="field" name="settlementType">
            <option value="FIXED_COST" ${state.type === 'FIXED_COST' ? 'selected' : ''}>Harga modal tetap</option>
            <option value="REVENUE_SPLIT" ${state.type === 'REVENUE_SPLIT' ? 'selected' : ''}>Bagi hasil</option>
          </select>
          ${state.type === 'REVENUE_SPLIT' ? '<input class="field" name="sharePercent" inputmode="decimal" placeholder="Persen untuk butik, contoh 70" required />' : ''}
          <input class="field md:col-span-2" name="notes" placeholder="Catatan" />
        </div>
        <button class="btn mt-4" type="submit" ${state.busy ? 'disabled' : ''}>Simpan butik</button>
      </form>
      <div class="mt-4 grid gap-3">
        ${state.loading ? '<p class="rounded-[1.3rem] bg-card p-4 text-sm text-stone-500">Memuat data butik...</p>' : state.boutiques.map((boutique) => {
          const account = accountOf(boutique.id)
          const editing = state.editingId === boutique.id
          const resetting = account && state.resettingUserId === account.id
          return `<article class="rounded-[1.3rem] bg-card p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="font-serif text-2xl">${esc(boutique.name)}</h2>
                <p class="text-sm text-stone-500">${boutique.settlementType === 'FIXED_COST' ? 'Harga modal tetap' : `Bagi hasil ${esc(boutique.sharePercent)}%`}${boutique.phone ? ` · ${esc(boutique.phone)}` : ''}</p>
                ${boutique.notes ? `<p class="mt-1 text-xs text-ink/60">${esc(boutique.notes)}</p>` : ''}
                ${boutique.active ? '' : '<p class="mt-1 text-sm text-clay">Nonaktif</p>'}
              </div>
              <div class="flex gap-2">
                <button class="btn-ghost" type="button" data-edit="${boutique.id}">${editing ? 'Tutup' : 'Edit'}</button>
                <button class="btn-ghost" type="button" data-toggle="${boutique.id}">${boutique.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              </div>
            </div>
            ${editing ? `
              <form class="mt-4 grid gap-2 border-t border-line pt-4 md:grid-cols-2" data-form="edit" data-id="${boutique.id}">
                <input class="field" name="name" value="${esc(boutique.name)}" placeholder="Nama butik" required />
                <input class="field" name="phone" value="${esc(boutique.phone || '')}" placeholder="Telepon" />
                <select class="field" name="settlementType">
                  <option value="FIXED_COST" ${state.editType === 'FIXED_COST' ? 'selected' : ''}>Harga modal tetap</option>
                  <option value="REVENUE_SPLIT" ${state.editType === 'REVENUE_SPLIT' ? 'selected' : ''}>Bagi hasil</option>
                </select>
                ${state.editType === 'REVENUE_SPLIT' ? `<input class="field" name="sharePercent" inputmode="decimal" value="${esc(boutique.sharePercent ?? '')}" placeholder="Persen untuk butik" required />` : ''}
                <input class="field md:col-span-2" name="notes" value="${esc(boutique.notes || '')}" placeholder="Catatan" />
                <div class="flex gap-2 md:col-span-2">
                  <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Simpan perubahan</button>
                  <button class="btn-ghost" type="button" data-cancel-edit>Batal</button>
                </div>
              </form>
            ` : ''}
            ${account ? `
              <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                <span>Akun: <strong>${esc(account.username)}</strong>${account.active ? '' : ' (nonaktif)'}</span>
                <button class="text-xs text-ink/70 underline" type="button" data-reset-user="${account.id}">${resetting ? 'Batal reset' : 'Reset sandi'}</button>
              </div>
              ${resetting ? `
                <form class="mt-2 flex flex-wrap gap-2" data-form="reset" data-id="${account.id}">
                  <input class="field flex-1" name="password" type="password" placeholder="Kata sandi baru (min. 8 karakter)" required />
                  <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Simpan sandi</button>
                </form>
              ` : ''}
            ` : `
              <form class="mt-3 grid gap-2 border-t border-line pt-3 md:grid-cols-4" data-form="account" data-id="${boutique.id}">
                <input class="field" name="name" placeholder="Nama akun" required />
                <input class="field" name="username" placeholder="Nama pengguna" required />
                <input class="field" name="password" type="password" placeholder="Kata sandi" required />
                <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Buat akun</button>
              </form>`}
          </article>`
        }).join('')}
      </div>
    `
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (state.busy) return
    const form = event.target
    const data = Object.fromEntries(new FormData(form))
    state.error = ''
    state.toast = ''
    state.busy = true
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
        state.toast = 'Butik tersimpan.'
      }
      if (form.dataset.form === 'edit') {
        const current = state.boutiques.find((row) => row.id === form.dataset.id)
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
      if (form.dataset.form === 'account') {
        await api(`/api/boutiques/${form.dataset.id}/users`, {
          method: 'POST',
          body: JSON.stringify(data),
        })
        state.toast = 'Akun butik dibuat.'
      }
      if (form.dataset.form === 'reset') {
        await api(`/api/users/${form.dataset.id}/password`, {
          method: 'PATCH',
          body: JSON.stringify({ password: data.password }),
        })
        state.resettingUserId = ''
        state.toast = 'Kata sandi akun butik diperbarui.'
      }
      state.busy = false
      await load()
    } catch (err) {
      state.busy = false
      state.error = err.message
      render()
    }
  }

  async function onClick(event) {
    const editButton = event.target.closest('[data-edit]')
    if (editButton) {
      const id = editButton.dataset.edit
      if (state.editingId === id) {
        state.editingId = ''
      } else {
        const row = state.boutiques.find((item) => item.id === id)
        state.editingId = id
        state.editType = row?.settlementType || 'FIXED_COST'
      }
      render()
      return
    }
    if (event.target.closest('[data-cancel-edit]')) {
      state.editingId = ''
      render()
      return
    }
    const resetButton = event.target.closest('[data-reset-user]')
    if (resetButton) {
      const id = resetButton.dataset.resetUser
      state.resettingUserId = state.resettingUserId === id ? '' : id
      render()
      return
    }
    const button = event.target.closest('[data-toggle]')
    if (!button) return
    const boutique = state.boutiques.find((row) => row.id === button.dataset.toggle)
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
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }
}
