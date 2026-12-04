import { api, session, withQuery } from '../api'
import { esc, plainAmount, rupiah, statusLabel, waktu } from '../format'
import { paintPhotos } from '../photos'

const FILTERS = [
  { id: 'IN_STOCK', label: 'Siap jual' },
  { id: '', label: 'Semua' },
  { id: 'SOLD', label: 'Laku' },
  { id: 'RETURNED', label: 'Kembali' },
  { id: 'DAMAGED', label: 'Rusak' },
]

const CONFIRM_TEXT = {
  return: 'Yakin kembalikan barang ini ke butik tanpa transaksi?',
  'cancel-stock': 'Yakin batalkan penjualan dan kembalikan ke rak?',
  'cancel-return': 'Yakin batalkan penjualan dan kembalikan ke butik?',
}

export function mountItems(root) {
  const staff = session.user?.role !== 'BOUTIQUE'
  const state = {
    items: [],
    boutiques: [],
    status: staff ? 'IN_STOCK' : '',
    boutiqueId: '',
    query: '',
    selectedId: '',
    adding: false,
    more: false,
    confirmAction: '',
    confirmDamage: false,
    error: '',
    toast: '',
    busy: false,
    file: null,
    preview: '',
    damageFile: null,
    damagePreview: '',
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
      if (state.selectedId && !state.items.some((item) => item.id === state.selectedId)) {
        state.selectedId = ''
        resetDetailState()
      }
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    render()
  }

  function visible() {
    const query = state.query.trim().toLowerCase()
    return state.items.filter((item) => {
      if (state.boutiqueId && item.boutiqueId !== state.boutiqueId) return false
      if (!query) return true
      return `${item.name} ${item.boutiqueName}`.toLowerCase().includes(query)
    })
  }

  function selected() {
    return state.items.find((item) => item.id === state.selectedId) || null
  }

  function render() {
    const item = selected()
    const rows = visible()
    root.innerHTML = `
      <div class="text-center">
        <p class="text-xs tracking-[0.22em] text-ink/50 uppercase">Edisi rak</p>
        <h1 class="mt-2 font-serif text-5xl font-normal leading-none">Siap dijual</h1>
        <p class="mx-auto mt-3 max-w-md text-sm text-ink/70">${staff ? 'Ketuk satu potong. Harga sudah terisi, tinggal catat laku.' : 'Barang titipan butik ini.'}</p>
        ${staff ? '<button class="btn mt-5" type="button" data-add>Tambah barang</button>' : ''}
      </div>
      <div class="mt-5 flex gap-2 overflow-x-auto pb-1">
        ${FILTERS.map((filter) => `
          <button class="chip shrink-0" type="button" data-filter="${filter.id}" aria-pressed="${state.status === filter.id}">${filter.label}</button>
        `).join('')}
      </div>
      <div class="mt-3 grid gap-2 ${staff && state.boutiques.length > 0 ? 'sm:grid-cols-[1fr_220px]' : ''}">
        <input id="find" class="field" placeholder="Cari nama atau butik" value="${esc(state.query)}" />
        ${staff && state.boutiques.length > 0 ? `
          <select id="boutique-filter" class="field" aria-label="Filter butik">
            <option value="">Semua butik</option>
            ${state.boutiques.map((row) => `<option value="${row.id}" ${state.boutiqueId === row.id ? 'selected' : ''}>${esc(row.name)}</option>`).join('')}
          </select>
        ` : ''}
      </div>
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
      <p class="mt-3 truncate text-center font-serif text-2xl leading-none">${esc(item.name)}</p>
      <p class="truncate text-center text-[11px] tracking-[0.14em] text-ink/50 uppercase">${esc(item.boutiqueName)}</p>
      <p class="text-center text-sm">${rupiah(item.soldPrice || item.listPrice)}</p>
    </button>`
  }

  function confirmBox(action) {
    return `<div class="rounded-2xl border border-clay/40 bg-[#fdf4f6] p-3 text-sm">
      <p class="font-medium text-ink">${CONFIRM_TEXT[action]}</p>
      <div class="mt-2.5 flex gap-2">
        <button class="btn flex-1" type="button" data-confirm-action="${action}" ${state.busy ? 'disabled' : ''}>Ya, lanjutkan</button>
        <button class="btn-ghost flex-1" type="button" data-cancel-confirm ${state.busy ? 'disabled' : ''}>Batal</button>
      </div>
    </div>`
  }

  function panel(item) {
    const badgeTone = item.status === 'IN_STOCK'
      ? 'bg-moss/10 text-moss'
      : item.status === 'SOLD'
        ? 'bg-clay/20 text-ink'
        : 'bg-stone-100 text-stone-600'
    const isCancelConfirm = state.confirmAction === 'cancel-stock' || state.confirmAction === 'cancel-return'
    return `<article class="rounded-[1.6rem] border border-line bg-card p-5 shadow-[0_20px_50px_rgba(59,43,50,0.08)]">
      <div class="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line lg:hidden"></div>
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-[0.12em] uppercase ${badgeTone}">${statusLabel[item.status]}</span>
            ${item.receivedAt ? `<span class="text-[11px] text-ink/45">${esc(waktu(item.receivedAt))}</span>` : ''}
          </div>
          <h2 class="mt-2 font-serif text-[2rem] leading-[1.08] text-ink">${esc(item.name)}</h2>
          <p class="mt-1 text-xs tracking-[0.14em] text-ink/55 uppercase">${esc(item.boutiqueName)}</p>
        </div>
        <button class="shrink-0 rounded-full border border-line px-3 py-1 text-[11px] tracking-[0.12em] text-ink/70 uppercase transition hover:border-ink hover:text-ink lg:hidden" type="button" data-close>Tutup</button>
      </div>
      <div class="mt-4 flex items-center justify-center overflow-hidden rounded-[1.25rem] border border-line bg-gradient-to-b from-[#faf2eb] to-[#f1e4d8] p-2">
        ${item.photoId
          ? `<img data-photo="${item.photoId}" alt="${esc(item.name)}" class="max-h-[24rem] w-full rounded-xl object-contain opacity-0 transition-opacity duration-300" />`
          : `<div class="grid h-52 w-full place-items-center font-serif text-6xl text-ink/25">${esc(item.name.slice(0, 1))}</div>`}
      </div>
      <div class="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-paper/80 p-3.5">
        <div>
          <p class="text-[11px] tracking-[0.12em] text-ink/50 uppercase">Harga di rak</p>
          <p class="mt-0.5 text-base font-medium text-ink">${rupiah(item.listPrice)}</p>
        </div>
        ${item.costPrice ? `<div>
          <p class="text-[11px] tracking-[0.12em] text-ink/50 uppercase">Ke butik</p>
          <p class="mt-0.5 text-base text-ink/80">${rupiah(item.costPrice)}</p>
        </div>` : ''}
        ${item.soldPrice ? `<div class="col-span-2 flex items-center justify-between border-t border-line pt-2.5 text-sm">
          <span class="text-ink/60">Laku <strong class="font-medium text-ink">${rupiah(item.soldPrice)}</strong></span>
          <span class="text-ink/60">Hak butik <strong class="font-medium text-ink">${rupiah(item.boutiqueShare)}</strong></span>
        </div>` : ''}
      </div>
      ${item.note ? `<p class="mt-3 rounded-xl border border-line/80 bg-paper/50 px-3.5 py-2.5 text-sm leading-relaxed text-ink/75">${esc(item.note)}</p>` : ''}
      ${staff && item.status === 'IN_STOCK' ? `<div class="mt-4 border-t border-line pt-4">${sellBox(item)}</div>` : ''}
      ${staff && item.status === 'SOLD' ? `
        <div class="mt-4 grid gap-2 border-t border-line pt-4">
          ${isCancelConfirm ? confirmBox(state.confirmAction) : `
            <button class="btn-ghost" type="button" data-action="cancel-stock">Batal jual, kembali ke rak</button>
            <button class="btn-ghost" type="button" data-action="cancel-return">Batal jual, kembalikan ke butik</button>
          `}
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
      ${state.confirmAction === 'return' ? confirmBox('return') : '<button class="btn-ghost" type="button" data-action="return">Kembalikan ke butik, tanpa uang</button>'}
      <form data-form="damage" class="rounded-2xl border border-line p-3">
        <p class="text-sm font-medium">Rusak, ganti ke butik</p>
        <input class="field mt-2" name="amount" inputmode="decimal" placeholder="Nominal ganti" value="${plainAmount(item.costPrice)}" />
        <input class="field mt-2" name="note" placeholder="Catatan" />
        <label class="btn-ghost mt-2 w-full">
          ${state.damageFile ? 'Ganti foto kerusakan' : 'Foto kerusakan'}
          <input class="hidden" data-damage-file name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
        </label>
        ${state.damagePreview ? `
          <div class="mt-2 flex items-center gap-2.5 rounded-xl border border-line bg-paper p-2">
            <img src="${state.damagePreview}" alt="Preview foto kerusakan" class="h-12 w-12 shrink-0 rounded-lg object-cover" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-medium text-ink">${esc(state.damageFile?.name || 'Foto terpilih')}</p>
              <button class="mt-0.5 text-xs text-rose-700 underline" type="button" data-clear-damage-photo>Hapus foto</button>
            </div>
          </div>
        ` : ''}
        ${state.confirmDamage ? `
          <div class="mt-3 rounded-xl border border-clay/40 bg-[#fdf4f6] p-3 text-sm">
            <p class="font-medium text-ink">Yakin tandai barang ini rusak?</p>
            <div class="mt-2 flex gap-2">
              <button class="btn flex-1" type="submit" ${state.busy ? 'disabled' : ''}>Ya, tandai rusak</button>
              <button class="btn-ghost flex-1" type="button" data-cancel-damage ${state.busy ? 'disabled' : ''}>Batal</button>
            </div>
          </div>
        ` : '<button class="btn mt-3 w-full" type="submit">Tandai rusak</button>'}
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
        ${state.preview ? `<img src="${state.preview}" alt="" class="mt-3 h-48 w-full rounded-2xl object-contain bg-paper" />` : ''}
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
        <label class="mt-3 block text-sm">Catatan
          <textarea class="field mt-1 min-h-[4.5rem] resize-y" name="note" placeholder="Ukuran, warna, atau kondisi (opsional)"></textarea>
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
      resetDetailState()
      await load()
      return
    }
    const cardButton = event.target.closest('[data-item]')
    if (cardButton) {
      state.selectedId = cardButton.dataset.item
      resetDetailState()
      state.toast = ''
      render()
      return
    }
    if (event.target.closest('[data-close]')) {
      state.selectedId = ''
      resetDetailState()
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
      state.confirmAction = ''
      state.confirmDamage = false
      render()
      return
    }
    if (event.target.closest('[data-cancel-confirm]')) {
      state.confirmAction = ''
      render()
      return
    }
    if (event.target.closest('[data-cancel-damage]')) {
      const draft = readDamage()
      state.confirmDamage = false
      render()
      fillDamage(draft)
      return
    }
    if (event.target.closest('[data-clear-damage-photo]')) {
      const draft = readDamage()
      clearDamagePhoto()
      render()
      fillDamage(draft)
      return
    }
    const confirmButton = event.target.closest('[data-confirm-action]')
    if (confirmButton) {
      await run(confirmButton.dataset.confirmAction)
      return
    }
    const action = event.target.closest('[data-action]')
    if (action) {
      state.confirmAction = action.dataset.action
      render()
    }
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
    if (event.target.id === 'boutique-filter') {
      state.boutiqueId = event.target.value
      state.selectedId = ''
      resetDetailState()
      render()
      return
    }
    if (event.target.dataset.file !== undefined) {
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
    if (event.target.dataset.damageFile !== undefined) {
      const file = event.target.files?.[0]
      if (!file) return
      const draft = readDamage()
      clearDamagePhoto()
      state.damageFile = file
      state.damagePreview = URL.createObjectURL(file)
      render()
      fillDamage(draft)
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
    if (event.target.dataset.photoInput !== undefined) replacePhoto(event.target.files?.[0])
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
      if (!state.confirmDamage) {
        const draft = readDamage()
        state.confirmDamage = true
        render()
        fillDamage(draft)
        return
      }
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
      if (!body.get('name')?.trim()) body.delete('name')
      if (!body.get('costPrice')) body.delete('costPrice')
      if (!body.get('note')?.trim()) body.delete('note')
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
        resetDetailState()
      } else if (action === 'return') {
        await api(`/api/items/${item.id}/return`, { method: 'POST' })
        state.toast = 'Dikembalikan ke butik.'
        state.selectedId = ''
        resetDetailState()
      } else if (action === 'cancel-stock' || action === 'cancel-return') {
        await api(`/api/items/${item.id}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ disposition: action === 'cancel-stock' ? 'RESTOCK' : 'RETURN_TO_BOUTIQUE' }),
        })
        state.toast = 'Penjualan dibatalkan.'
        state.selectedId = ''
        resetDetailState()
      } else if (action === 'damage') {
        const data = new FormData(extra)
        const body = new FormData()
        if (data.get('amount')) body.append('amount', data.get('amount'))
        if (data.get('note')) body.append('note', data.get('note'))
        if (state.damageFile) body.append('photo', state.damageFile)
        await api(`/api/items/${item.id}/damage`, { method: 'POST', body })
        state.toast = 'Ditandai rusak.'
        state.selectedId = ''
        resetDetailState()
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

  function readDamage() {
    const form = root.querySelector('[data-form="damage"]')
    if (!form) return {}
    return {
      amount: form.elements.amount?.value || '',
      note: form.elements.note?.value || '',
    }
  }

  function fillDamage(draft) {
    const form = root.querySelector('[data-form="damage"]')
    if (!form) return
    if (draft.amount !== undefined && form.elements.amount) form.elements.amount.value = draft.amount
    if (draft.note !== undefined && form.elements.note) form.elements.note.value = draft.note
  }

  function clearDamagePhoto() {
    if (state.damagePreview) URL.revokeObjectURL(state.damagePreview)
    state.damageFile = null
    state.damagePreview = ''
  }

  function resetDetailState() {
    state.more = false
    state.confirmAction = ''
    state.confirmDamage = false
    clearDamagePhoto()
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
    clearDamagePhoto()
    root.replaceChildren()
  }
}
