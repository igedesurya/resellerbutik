import { api, session, withQuery } from '../api'
import { esc, plainAmount, rupiah, statusLabel } from '../format'
import { paintPhotos } from '../photos'

const FILTERS = [
  { id: 'IN_STOCK', label: 'Siap jual' },
  { id: '', label: 'Semua' },
  { id: 'SOLD', label: 'Laku' },
  { id: 'RETURNED', label: 'Kembali' },
  { id: 'DAMAGED', label: 'Rusak' },
]

export function mountItems(root) {
  const staff = session.user?.role !== 'BOUTIQUE'
  const state = {
    items: [],
    boutiques: [],
    status: staff ? 'IN_STOCK' : '',
    query: '',
    selectedId: '',
    adding: false,
    more: false,
    error: '',
    toast: '',
    busy: false,
    file: null,
    preview: '',
  }

  root.addEventListener('click', onClick)
  root.addEventListener('submit', onSubmit)
  root.addEventListener('input', onInput)
  root.addEventListener('change', onChange)
  load()

  async function load() {
    try {
      if (staff && state.boutiques.length === 0) state.boutiques = await api('/api/boutiques')
      state.items = await api(withQuery('/api/items', { status: state.status }))
      if (state.selectedId && !state.items.some((item) => item.id === state.selectedId)) state.selectedId = ''
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    render()
  }

  function visible() {
    const query = state.query.trim().toLowerCase()
    return state.items.filter((item) => {
      if (!query) return true
      return `${item.name} ${item.boutiqueName}`.toLowerCase().includes(query)
    })
  }

  function selected() {
    return state.items.find((item) => item.id === state.selectedId) || null
  }

  function boutique() {
    const select = root.querySelector('[name="boutiqueId"]')
    const id = select?.value
    return state.boutiques.find((row) => row.id === id)
  }

  function render() {
    const item = selected()
    const rows = visible()
    root.innerHTML = `
      <div class="flex items-end justify-between gap-3">
        <div>
          <p class="text-xs tracking-[0.18em] text-stone-500 uppercase">Rak</p>
          <h1 class="font-serif text-4xl leading-none">Barang</h1>
          <p class="mt-2 text-sm text-stone-500">${staff ? 'Ketuk barang, lalu catat laku.' : 'Barang titipan butik ini.'}</p>
        </div>
        ${staff ? '<button class="btn" type="button" data-add>Tambah</button>' : ''}
      </div>
      <div class="mt-5 flex gap-2 overflow-x-auto pb-1">
        ${FILTERS.map((filter) => `
          <button class="chip shrink-0" type="button" data-filter="${filter.id}" aria-pressed="${state.status === filter.id}">${filter.label}</button>
        `).join('')}
      </div>
      <input id="find" class="field mt-3" placeholder="Cari nama atau butik" value="${esc(state.query)}" />
      ${state.error ? `<p class="mt-3 text-sm text-rose-700">${esc(state.error)}</p>` : ''}
      ${state.toast ? `<p class="mt-3 text-sm text-moss">${esc(state.toast)}</p>` : ''}
      <div class="mt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div>
          ${rows.length === 0 ? empty() : `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">${rows.map(card).join('')}</div>`}
        </div>
        <aside class="sticky top-6 hidden lg:block">${item ? panel(item) : hint()}</aside>
      </div>
      ${item ? `<div class="lg:hidden"><button class="fixed inset-0 z-30 bg-ink/40" type="button" data-close aria-label="Tutup"></button><div class="sheet">${panel(item)}</div></div>` : ''}
      ${state.adding ? addSheet() : ''}
    `
    paintPhotos(root)
  }

  function empty() {
    const label = FILTERS.find((filter) => filter.id === state.status)?.label || 'barang'
    return `<div class="rounded-[1.4rem] border border-dashed border-line bg-card px-6 py-16 text-center">
      <p class="font-serif text-3xl">Rak kosong</p>
      <p class="mt-2 text-sm text-stone-500">Belum ada ${esc(label.toLowerCase())}.</p>
    </div>`
  }

  function hint() {
    return `<div class="rounded-[1.4rem] bg-ink px-6 py-8 text-stone-100">
      <p class="font-serif text-3xl leading-tight">Pilih satu barang.</p>
      <p class="mt-3 text-sm text-stone-300">Harga jual sudah terisi. Tinggal tekan catat laku.</p>
    </div>`
  }

  function card(item) {
    const sold = item.status !== 'IN_STOCK'
    return `<button class="text-left" type="button" data-item="${item.id}">
      <div class="look relative">
        ${item.photoId ? `<img data-photo="${item.photoId}" alt="" class="h-full w-full object-cover opacity-0 ${sold ? 'grayscale' : ''}" />` : `<span class="absolute inset-0 grid place-items-center font-serif text-4xl text-ink/30">${esc(item.name.slice(0, 1))}</span>`}
        <span class="absolute left-2 top-2 rounded-full bg-card/95 px-2 py-1 text-[11px] font-medium">${statusLabel[item.status]}</span>
      </div>
      <p class="mt-2 truncate text-sm font-medium">${esc(item.name)}</p>
      <p class="truncate text-xs text-stone-500">${esc(item.boutiqueName)}</p>
      <p class="text-sm">${rupiah(item.soldPrice || item.listPrice)}</p>
    </button>`
  }

  function panel(item) {
    return `<article class="rounded-[1.4rem] bg-card p-4 shadow-[0_16px_40px_rgba(28,22,18,0.06)]">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xs tracking-[0.16em] text-stone-500 uppercase">${statusLabel[item.status]}</p>
          <h2 class="font-serif text-3xl leading-none">${esc(item.name)}</h2>
          <p class="mt-1 text-sm text-stone-500">${esc(item.boutiqueName)}</p>
        </div>
        <button class="btn-ghost lg:hidden" type="button" data-close>Tutup</button>
      </div>
      <div class="swatch mt-4">
        ${item.photoId ? `<img data-photo="${item.photoId}" alt="" class="h-full w-full object-cover opacity-0" />` : `<span class="grid h-full place-items-center font-serif text-6xl text-ink/25">${esc(item.name.slice(0, 1))}</span>`}
      </div>
      <p class="mt-4 text-sm">Harga di rak ${rupiah(item.listPrice)}</p>
      ${item.costPrice ? `<p class="text-sm text-stone-500">Ke butik ${rupiah(item.costPrice)}</p>` : ''}
      ${item.soldPrice ? `<p class="mt-1 text-sm">Laku ${rupiah(item.soldPrice)} · hak butik ${rupiah(item.boutiqueShare)}</p>` : ''}
      ${staff && item.status === 'IN_STOCK' ? sellBox(item) : ''}
      ${staff && item.status === 'SOLD' ? `
        <div class="mt-4 grid gap-2">
          <button class="btn-ghost" type="button" data-action="cancel-stock">Batal jual, kembali ke rak</button>
          <button class="btn-ghost" type="button" data-action="cancel-return">Batal jual, kembalikan ke butik</button>
        </div>` : ''}
      ${staff ? photoButton(item) : ''}
    </article>`
  }

  function sellBox(item) {
    return `<form class="mt-4" data-form="sell">
      <label class="text-sm">Harga laku
        <input class="field mt-1 text-lg" name="soldPrice" inputmode="decimal" value="${plainAmount(item.listPrice)}" required />
      </label>
      <button class="btn-sell sticky bottom-0 mt-3" type="submit" ${state.busy ? 'disabled' : ''}>Catat laku</button>
    </form>
    <button class="mt-3 text-sm text-stone-500 underline" type="button" data-more>${state.more ? 'Sembunyikan' : 'Kembalikan atau rusak'}</button>
    ${state.more ? `<div class="mt-3 grid gap-3">
      <button class="btn-ghost" type="button" data-action="return">Kembalikan ke butik, tanpa uang</button>
      <form data-form="damage" class="rounded-2xl border border-line p-3">
        <p class="text-sm font-medium">Rusak, ganti ke butik</p>
        <input class="field mt-2" name="amount" inputmode="decimal" placeholder="Nominal ganti" value="${plainAmount(item.costPrice)}" />
        <input class="field mt-2" name="note" placeholder="Catatan" />
        <label class="btn-ghost mt-2 w-full">Foto kerusakan
          <input class="hidden" name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
        </label>
        <button class="btn mt-3 w-full" type="submit">Tandai rusak</button>
      </form>
    </div>` : ''}`
  }

  function photoButton(item) {
    return `<label class="btn-ghost mt-4 w-full">
      ${item.photoId ? 'Ganti foto' : 'Pasang foto'}
      <input class="hidden" data-photo-input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
    </label>`
  }

  function addSheet() {
    const chosen = state.boutiques.find((row) => row.id === root.querySelector?.('[name=boutiqueId]')?.value)
    const needsCost = chosen?.settlementType === 'FIXED_COST'
    return `<div>
      <button class="fixed inset-0 z-30 bg-ink/40" type="button" data-cancel-add aria-label="Tutup"></button>
      <form class="sheet z-40" data-form="add">
        <div class="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line"></div>
        <h2 class="font-serif text-3xl">Barang baru</h2>
        <p class="mt-1 text-sm text-stone-500">Foto boleh nanti.</p>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <label class="btn-ghost">Galeri<input class="hidden" data-file type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <label class="btn-ghost">Kamera<input class="hidden" data-file type="file" accept="image/jpeg,image/png,image/webp" capture="environment" /></label>
        </div>
        ${state.preview ? `<img src="${state.preview}" alt="" class="mt-3 h-48 w-full rounded-2xl object-cover" />` : ''}
        <label class="mt-4 block text-sm">Butik
          <select class="field mt-1" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.boutiques.filter((row) => row.active).map((row) => `<option value="${row.id}">${esc(row.name)}</option>`).join('')}
          </select>
        </label>
        <label class="mt-3 block text-sm">Nama
          <input class="field mt-1" name="name" placeholder="Opsional" />
        </label>
        <label class="mt-3 block text-sm">Harga jual
          <input class="field mt-1" name="listPrice" inputmode="decimal" required />
        </label>
        <label class="mt-3 block text-sm ${needsCost ? '' : 'hidden'}" data-cost>Harga ke butik
          <input class="field mt-1" name="costPrice" inputmode="decimal" ${needsCost ? 'required' : ''} />
        </label>
        <button class="btn mt-4 w-full" type="submit" ${state.busy ? 'disabled' : ''}>Simpan ke rak</button>
      </form>
    </div>`
  }

  async function onClick(event) {
    const filter = event.target.closest('[data-filter]')
    if (filter) {
      state.status = filter.dataset.filter
      state.selectedId = ''
      await load()
      return
    }
    const cardButton = event.target.closest('[data-item]')
    if (cardButton) {
      state.selectedId = cardButton.dataset.item
      state.more = false
      state.toast = ''
      render()
      return
    }
    if (event.target.closest('[data-close]')) {
      state.selectedId = ''
      render()
      return
    }
    if (event.target.closest('[data-add]')) {
      state.adding = true
      render()
      return
    }
    if (event.target.closest('[data-cancel-add]')) {
      closeAdd()
      return
    }
    if (event.target.closest('[data-more]')) {
      state.more = !state.more
      render()
      return
    }
    const action = event.target.closest('[data-action]')
    if (action) run(action.dataset.action)
  }

  function onInput(event) {
    if (event.target.id === 'find') {
      state.query = event.target.value
      const keep = event.target.selectionStart
      render()
      const find = root.querySelector('#find')
      find.focus()
      find.setSelectionRange(keep, keep)
    }
  }

  function onChange(event) {
    if (event.target.dataset.file) {
      const file = event.target.files?.[0]
      if (!file) return
      if (state.preview) URL.revokeObjectURL(state.preview)
      state.file = file
      state.preview = URL.createObjectURL(file)
      const draft = readAdd()
      render()
      fillAdd(draft)
      return
    }
    if (event.target.name === 'boutiqueId') {
      const row = state.boutiques.find((item) => item.id === event.target.value)
      const cost = root.querySelector('[data-cost]')
      const input = cost?.querySelector('input')
      const show = row?.settlementType === 'FIXED_COST'
      cost?.classList.toggle('hidden', !show)
      if (input) input.required = Boolean(show)
    }
    if (event.target.dataset.photoInput) replacePhoto(event.target.files?.[0])
  }

  async function onSubmit(event) {
    const form = event.target.closest('form')
    if (!form) return
    event.preventDefault()
    if (form.dataset.form === 'sell') {
      await run('sell', new FormData(form).get('soldPrice'))
      return
    }
    if (form.dataset.form === 'damage') {
      await run('damage', form)
      return
    }
    if (form.dataset.form === 'add') await createItem(form)
  }

  async function createItem(form) {
    state.busy = true
    state.error = ''
    try {
      const body = new FormData(form)
      if (!body.get('name')) body.delete('name')
      if (!body.get('costPrice')) body.delete('costPrice')
      if (state.file) body.set('photo', state.file)
      else body.delete('photo')
      await api('/api/items', { method: 'POST', body })
      closeAdd()
      state.toast = 'Masuk rak.'
      state.status = 'IN_STOCK'
      state.busy = false
      await load()
    } catch (err) {
      const draft = readAdd()
      state.error = err.message
      state.busy = false
      render()
      fillAdd(draft)
    }
  }

  async function run(action, extra) {
    const item = selected()
    if (!item) return
    state.busy = true
    state.error = ''
    try {
      if (action === 'sell') {
        await api(`/api/items/${item.id}/sell`, {
          method: 'POST',
          body: JSON.stringify({ soldPrice: extra }),
        })
        state.toast = `${item.name} tercatat laku.`
        state.selectedId = ''
      } else if (action === 'return') {
        await api(`/api/items/${item.id}/return`, { method: 'POST' })
        state.toast = 'Dikembalikan ke butik.'
        state.selectedId = ''
      } else if (action === 'cancel-stock' || action === 'cancel-return') {
        await api(`/api/items/${item.id}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ disposition: action === 'cancel-stock' ? 'RESTOCK' : 'RETURN_TO_BOUTIQUE' }),
        })
        state.toast = 'Penjualan dibatalkan.'
        state.selectedId = ''
      } else if (action === 'damage') {
        const data = new FormData(extra)
        const body = new FormData()
        if (data.get('amount')) body.append('amount', data.get('amount'))
        if (data.get('note')) body.append('note', data.get('note'))
        if (data.get('photo') instanceof File && data.get('photo').size) body.append('photo', data.get('photo'))
        await api(`/api/items/${item.id}/damage`, { method: 'POST', body })
        state.toast = 'Ditandai rusak.'
        state.selectedId = ''
      }
      state.busy = false
      await load()
    } catch (err) {
      state.error = err.message
      state.busy = false
      render()
    }
  }

  async function replacePhoto(file) {
    const item = selected()
    if (!file || !item) return
    try {
      const body = new FormData()
      body.append('photo', file)
      await api(`/api/items/${item.id}/photo`, { method: 'PUT', body })
      state.toast = 'Foto tersimpan.'
      await load()
    } catch (err) {
      state.error = err.message
      render()
    }
  }

  function readAdd() {
    const form = root.querySelector('[data-form="add"]')
    return form ? Object.fromEntries(new FormData(form)) : {}
  }

  function fillAdd(draft) {
    const form = root.querySelector('[data-form="add"]')
    if (!form) return
    Object.entries(draft).forEach(([key, value]) => {
      const field = form.elements[key]
      if (field && key !== 'photo') field.value = value
    })
    form.querySelector('[name="boutiqueId"]')?.dispatchEvent(new Event('change', { bubbles: true }))
  }

  function closeAdd() {
    if (state.preview) URL.revokeObjectURL(state.preview)
    state.adding = false
    state.file = null
    state.preview = ''
    state.busy = false
    render()
  }

  return () => {
    if (state.preview) URL.revokeObjectURL(state.preview)
    root.replaceChildren()
  }
}
