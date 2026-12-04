import { api } from '../api'
import { esc } from '../format'
import { guard } from '../form'
import { bindList, createList, emptyState, pager, searchBox } from '../list'

export function mountStaff(root) {
  const state = { error: '', toast: '', resettingId: '' }
  const list = createList({ path: '/api/users', size: 20, params: () => ({ role: 'STAFF' }), onChange: renderList })

  root.innerHTML = `
    <p class="eyebrow">Toko</p>
    <h1 class="page-title">Staf</h1>
    <div data-msgs></div>
    <form class="card mt-5 grid gap-2 md:grid-cols-4" data-form="create">
      <input class="field" name="name" placeholder="Nama" required />
      <input class="field" name="username" placeholder="Nama pengguna" required />
      <input class="field" name="password" type="password" placeholder="Kata sandi" required />
      <button class="btn" type="submit">Simpan staf</button>
    </form>
    <section data-list-anchor class="mt-8 scroll-mt-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <h2 class="section-title">Daftar staf</h2>
        ${searchBox(list, { placeholder: 'Cari nama atau username…', className: 'w-full sm:w-72' })}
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
  renderMsgs()
  list.load()

  function renderMsgs() {
    const error = state.error || list.state.error
    root.querySelector('[data-msgs]').innerHTML = `
      ${error ? `<p class="alert mt-3">${esc(error)}</p>` : ''}
      ${state.toast ? `<p class="toast mt-3">${esc(state.toast)}</p>` : ''}`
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
          noun: 'staf',
          empty: '<p class="text-sm text-muted">Belum ada staf.</p>',
        })}</div>`
      : `<div class="grid gap-3">${items.map((user) => `
          <article class="card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <span class="monogram shrink-0">${esc(user.name.trim().slice(0, 1).toUpperCase())}</span>
                <div class="min-w-0">
                  <p class="truncate font-medium">${esc(user.name)}</p>
                  <p class="truncate text-sm text-muted">${esc(user.username)}${user.active ? '' : ' · nonaktif'}</p>
                </div>
              </div>
              <div class="flex shrink-0 gap-2">
                <button class="btn-ghost" type="button" data-reset="${user.id}">${state.resettingId === user.id ? 'Batal reset' : 'Reset sandi'}</button>
                <button class="btn-ghost" type="button" data-toggle="${user.id}">${user.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              </div>
            </div>
            ${state.resettingId === user.id ? `<form class="mt-3 flex flex-wrap gap-2 border-t border-line pt-3" data-form="reset" data-id="${user.id}">
              <input class="field flex-1" name="password" type="password" placeholder="Kata sandi baru (min. 8 karakter)" minlength="8" required />
              <button class="btn" type="submit">Simpan sandi</button>
            </form>` : ''}
          </article>`).join('')}</div>${pager(list, { noun: 'staf' })}`
  }

  async function onSubmit(event) {
    event.preventDefault()
    const form = event.target
    state.error = ''
    state.toast = ''
    try {
      if (form.dataset.form === 'reset') {
        await api(`/api/users/${form.dataset.id}/password`, {
          method: 'PATCH',
          body: JSON.stringify({ password: new FormData(form).get('password') }),
        })
        state.resettingId = ''
        state.toast = 'Kata sandi staf diperbarui.'
        renderList()
        return
      }
      await api('/api/users', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      form.reset()
      state.toast = 'Staf tersimpan.'
      await list.refresh()
    } catch (err) {
      state.error = err.message
      renderMsgs()
    }
  }

  async function onClick(event) {
    const reset = event.target.closest('[data-reset]')
    if (reset) {
      state.resettingId = state.resettingId === reset.dataset.reset ? '' : reset.dataset.reset
      renderList()
      return
    }
    const button = event.target.closest('[data-toggle]')
    if (!button) return
    const user = list.state.items.find((row) => row.id === button.dataset.toggle)
    if (!user) return
    try {
      await api(`/api/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !user.active }),
      })
      await list.refresh()
    } catch (err) {
      state.error = err.message
      renderMsgs()
    }
  }

  return unbind
}
