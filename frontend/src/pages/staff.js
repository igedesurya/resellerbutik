import { api } from '../api'
import { esc } from '../format'

export function mountStaff(root) {
  const state = { users: [], error: '', toast: '' }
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
        <button class="btn" type="submit">Simpan staf</button>
      </form>
      <div class="mt-4 grid gap-3">
        ${staff.length === 0 ? '<p class="rounded-[1.3rem] bg-card p-4 text-sm text-stone-500">Belum ada staf.</p>' : staff.map((user) => `
          <article class="flex items-center justify-between gap-3 rounded-[1.3rem] bg-card p-4">
            <div>
              <p class="font-medium">${esc(user.name)}</p>
              <p class="text-sm text-stone-500">${esc(user.username)}${user.active ? '' : ' · nonaktif'}</p>
            </div>
            <button class="btn-ghost" type="button" data-toggle="${user.id}">${user.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </article>`).join('')}
      </div>
    `
  }

  async function onSubmit(event) {
    event.preventDefault()
    try {
      await api('/api/users', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(event.target))),
      })
      state.toast = 'Staf tersimpan.'
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }

  async function onClick(event) {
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
