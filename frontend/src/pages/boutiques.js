import { api } from '../api'
import { esc } from '../format'

export function mountBoutiques(root) {
  const state = { boutiques: [], users: [], error: '', toast: '', type: 'FIXED_COST' }
  root.addEventListener('submit', onSubmit)
  root.addEventListener('click', onClick)
  root.addEventListener('change', (event) => {
    if (event.target.name === 'settlementType') {
      state.type = event.target.value
      render()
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
        <button class="btn mt-4" type="submit">Simpan butik</button>
      </form>
      <div class="mt-4 grid gap-3">
        ${state.boutiques.map((boutique) => {
          const account = accountOf(boutique.id)
          return `<article class="rounded-[1.3rem] bg-card p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="font-serif text-2xl">${esc(boutique.name)}</h2>
                <p class="text-sm text-stone-500">${boutique.settlementType === 'FIXED_COST' ? 'Harga modal tetap' : `Bagi hasil ${esc(boutique.sharePercent)}%`}${boutique.phone ? ` · ${esc(boutique.phone)}` : ''}</p>
                ${boutique.active ? '' : '<p class="mt-1 text-sm text-clay">Nonaktif</p>'}
              </div>
              <button class="btn-ghost" type="button" data-toggle="${boutique.id}">${boutique.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
            </div>
            ${account ? `<p class="mt-3 text-sm">Akun: ${esc(account.username)}${account.active ? '' : ' (nonaktif)'}</p>` : `
              <form class="mt-3 grid gap-2 md:grid-cols-4" data-form="account" data-id="${boutique.id}">
                <input class="field" name="name" placeholder="Nama akun" required />
                <input class="field" name="username" placeholder="Nama pengguna" required />
                <input class="field" name="password" type="password" placeholder="Kata sandi" required />
                <button class="btn" type="submit">Buat akun</button>
              </form>`}
          </article>`
        }).join('')}
      </div>
    `
  }

  async function onSubmit(event) {
    event.preventDefault()
    const form = event.target
    const data = Object.fromEntries(new FormData(form))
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
      if (form.dataset.form === 'account') {
        await api(`/api/boutiques/${form.dataset.id}/users`, {
          method: 'POST',
          body: JSON.stringify(data),
        })
        state.toast = 'Akun butik dibuat.'
      }
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }

  async function onClick(event) {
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
