import { api } from '../api'
import { esc } from '../format'

export function mountStaff(root) {
  const state = { users: [], loading: true, busy: false, error: '', toast: '', resettingId: '' }
  root.addEventListener('submit', onSubmit)
  root.addEventListener('click', onClick)
  load()

  async function load() {
    try {
      state.users = await api('/api/users')
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    state.loading = false
    render()
  }

  function render() {
    const staff = state.users.filter((user) => user.role === 'STAFF')
    root.innerHTML = `
      <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Toko</p>
      <h1 class="font-serif text-4xl">Staf</h1>
      ${state.error ? `<p class="mt-3 text-sm text-rose-700">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="mt-3 text-sm text-moss">${esc(state.toast)}</p>` : ''}
      <form class="mt-5 grid gap-2 rounded-[1.3rem] bg-card p-4 md:grid-cols-4" data-form="create">
        <input class="field" name="name" placeholder="Nama" required />
        <input class="field" name="username" placeholder="Nama pengguna" required />
        <input class="field" name="password" type="password" placeholder="Kata sandi" required />
        <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Simpan staf</button>
      </form>
      <div class="mt-4 grid gap-3">
        ${state.loading ? '<p class="rounded-[1.3rem] bg-card p-4 text-sm text-stone-500">Memuat data staf...</p>' : staff.length === 0 ? '<p class="rounded-[1.3rem] bg-card p-4 text-sm text-stone-500">Belum ada staf.</p>' : staff.map((user) => {
          const resetting = state.resettingId === user.id
          return `<article class="rounded-[1.3rem] bg-card p-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="font-medium">${esc(user.name)}</p>
                <p class="text-sm text-stone-500">${esc(user.username)}${user.active ? '' : ' · nonaktif'}</p>
              </div>
              <div class="flex gap-2">
                <button class="btn-ghost" type="button" data-reset="${user.id}">${resetting ? 'Batal reset' : 'Reset sandi'}</button>
                <button class="btn-ghost" type="button" data-toggle="${user.id}">${user.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              </div>
            </div>
            ${resetting ? `
              <form class="mt-3 flex flex-wrap gap-2 border-t border-line pt-3" data-form="reset" data-id="${user.id}">
                <input class="field flex-1" name="password" type="password" placeholder="Kata sandi baru (min. 8 karakter)" required />
                <button class="btn" type="submit" ${state.busy ? 'disabled' : ''}>Simpan sandi</button>
              </form>
            ` : ''}
          </article>`
        }).join('')}
      </div>
    `
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (state.busy) return
    const form = event.target
    state.error = ''
    state.toast = ''
    state.busy = true
    try {
      if (form.dataset.form === 'create') {
        await api('/api/users', {
          method: 'POST',
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        })
        state.toast = 'Staf tersimpan.'
      }
      if (form.dataset.form === 'reset') {
        const data = Object.fromEntries(new FormData(form))
        await api(`/api/users/${form.dataset.id}/password`, {
          method: 'PATCH',
          body: JSON.stringify({ password: data.password }),
        })
        state.resettingId = ''
        state.toast = 'Kata sandi staf diperbarui.'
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
    const resetButton = event.target.closest('[data-reset]')
    if (resetButton) {
      const id = resetButton.dataset.reset
      state.resettingId = state.resettingId === id ? '' : id
      render()
      return
    }
    const button = event.target.closest('[data-toggle]')
    if (!button) return
    const user = state.users.find((row) => row.id === button.dataset.toggle)
    if (!user) return
    try {
      await api(`/api/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !user.active }),
      })
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }
}
