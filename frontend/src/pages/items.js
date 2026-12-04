import { api, session } from '../api'
import { bindList, createList, emptyState, pager, searchBox } from '../list'
import { amountValue, esc, plainAmount, rupiah, statusLabel, waktu } from '../format'
import { guard } from '../form'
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
    boutiques: [],
    status: staff ? 'IN_STOCK' : '',
    boutiqueId: '',
    selectedId: '',
    adding: false,
    more: false,
    confirmAction: '',
    confirmDamage: false,
    damageFile: null,
    damagePreview: '',
    error: '',
    toast: '',
    busy: false,
    file: null,
    preview: '',
  }
  const list = createList({
    path: '/api/items',
    params: () => ({ status: state.status, boutiqueId: state.boutiqueId }),
    onChange: () => {
      if (state.selectedId && !list.state.items.some((item) => item.id === state.selectedId)) {
        state.selectedId = ''
        resetDetail()
      }
      render({ overlay: !state.adding })
    },
  })

  root.innerHTML = `
    <div class="flex items-end justify-between gap-3">
      <div>
        <p class="eyebrow">Rak</p>
        <h1 class="page-title">Barang</h1>
        <p class="mt-2 text-sm text-muted">${staff ? 'Ketuk barang, lalu catat laku.' : 'Barang titipan butik ini.'}</p>
      </div>
      ${staff ? '<button class="btn" type="button" data-add><span aria-hidden="true" class="text-lg leading-none">+</span> Tambah</button>' : ''}
    </div>
    <div data-filters class="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0"></div>
    <div class="mt-3 grid gap-2 ${staff ? 'sm:grid-cols-[1fr_220px]' : ''}">
      ${searchBox(list, { placeholder: 'Cari nama barang atau butik…' })}
      ${staff ? '<select class="field" data-boutique-filter aria-label="Filter butik"><option value="">Semua butik</option></select>' : ''}
    </div>
    <div data-msgs></div>
    <div data-list-anchor class="mt-5 scroll-mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
      <div data-results></div>
      <aside data-aside class="sticky top-10 hidden lg:block"></aside>
    </div>
    <div data-overlay></div>
  `
  const unbind = bindList(root, list)
  root.addEventListener('click', onClick)
  root.addEventListener('submit', onSubmit)
  root.addEventListener('change', onChange)
  render()
  load()

  async function load() {
    try {
      if (staff && state.boutiques.length === 0) {
        state.boutiques = await api('/api/boutiques/options')
        const filter = root.querySelector('[data-boutique-filter]')
        if (filter) {
          filter.innerHTML = `<option value="">Semua butik</option>${state.boutiques
            .map((row) => `<option value="${row.id}">${esc(row.name)}</option>`).join('')}`
        }
      }
      state.error = ''
    } catch (err) {
      state.error = err.message
    }
    await list.load()
  }

  function selected() {
    return list.state.items.find((item) => item.id === state.selectedId) || null
  }

  /** Re-renders everything except the search box, so typing keeps focus. */
  function render({ overlay = true } = {}) {
    const item = selected()
    const rows = list.state.items
    const error = state.error || list.state.error
    root.querySelector('[data-filters]').innerHTML = FILTERS.map((filter) => `
      <button class="chip shrink-0" type="button" data-filter="${filter.id}" aria-pressed="${state.status === filter.id}">${filter.label}</button>
    `).join('')
    root.querySelector('[data-msgs]').innerHTML = `
      ${error ? `<p class="alert mt-3">${esc(error)}</p>` : ''}
      ${state.toast ? `<p class="toast mt-3">${esc(state.toast)}</p>` : ''}`
    const results = root.querySelector('[data-results]')
    results.classList.toggle('is-loading', list.state.loading && list.state.loaded)
    results.innerHTML = !list.state.loaded
      ? skeleton()
      : rows.length === 0
        ? empty()
        : `<div class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">${rows.map(card).join('')}</div>${pager(list, { noun: 'barang' })}`
    root.querySelector('[data-aside]').innerHTML = item ? panel(item) : hint()
    if (overlay) {
      root.querySelector('[data-overlay]').innerHTML = `
        ${item ? `<div class="lg:hidden"><button class="scrim" type="button" data-close aria-label="Tutup"></button><div class="sheet"><div class="grabber"></div>${panel(item)}</div></div>` : ''}
        ${state.adding ? addSheet() : ''}`
    }
    paintPhotos(root)
  }

  function skeleton() {
    return `<div class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">${'<div><div class="look animate-pulse"></div><div class="mt-2.5 h-4 w-3/4 rounded-full bg-blush"></div></div>'.repeat(6)}</div>`
  }

  function empty() {
    const label = FILTERS.find((filter) => filter.id === state.status)?.label || 'barang'
    return `<div class="rounded-[1.4rem] border border-dashed border-petal bg-blush/40 px-6 py-16 text-center">
      <p class="sparkle text-2xl">✦</p>
      ${emptyState(list, {
        noun: 'barang',
        empty: `<p class="mt-2 font-serif text-3xl italic">Rak masih kosong</p>
          <p class="mt-2 text-sm text-muted">Belum ada ${esc(label.toLowerCase())}.</p>`,
      })}
    </div>`
  }

  function hint() {
    return `<div class="card-feature px-6 py-9">
      <p class="sparkle text-xl">✦</p>
      <p class="mt-2 font-serif text-3xl leading-tight italic">Pilih satu barang.</p>
      <p class="mt-3 text-sm text-ink/70">Harga jual sudah terisi. Tinggal tekan catat laku.</p>
    </div>`
  }

  function card(item) {
    const sold = item.status !== 'IN_STOCK'
    return `<button class="text-left" type="button" data-item="${item.id}" aria-current="${item.id === state.selectedId}">
      <div class="look relative">
        ${item.photoId ? `<img data-photo="${item.photoId}" alt="" class="h-full w-full object-cover opacity-0 transition-opacity duration-300 ${sold ? 'grayscale-[60%]' : ''}" />` : `<span class="absolute inset-0 grid place-items-center font-serif text-5xl italic text-rose/40">${esc(item.name.slice(0, 1))}</span>`}
        <span class="badge ${item.status === 'SOLD' ? 'badge-sold' : ''} absolute left-2.5 top-2.5">${statusLabel[item.status]}</span>
      </div>
      <p class="mt-2.5 truncate font-serif text-[1.15rem] leading-tight">${esc(item.name)}</p>
      <p class="truncate text-xs text-muted">${esc(item.boutiqueName)}</p>
      <p class="mt-1 text-sm font-medium text-rose-deep tabular-nums">${rupiah(item.soldPrice || item.listPrice)}</p>
    </button>`
  }

  function panel(item) {
    const badgeTone = item.status === 'IN_STOCK'
      ? 'bg-moss/10 text-moss'
      : item.status === 'SOLD'
        ? 'bg-petal text-rose-deep'
        : 'bg-stone-100 text-stone-600'
    return `<article class="rounded-[1.6rem] border border-line bg-card p-5 shadow-[0_20px_50px_rgba(59,43,50,0.08)]">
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
      <div class="mt-4 flex items-center justify-center overflow-hidden rounded-[1.25rem] border border-line bg-gradient-to-b from-[#f7f1ea] to-[#ece2d8] p-2">
        ${item.photoId
          ? `<img data-photo="${item.photoId}" alt="${esc(item.name)}" class="max-h-[24rem] w-full rounded-xl object-contain opacity-0 transition-opacity duration-300" />`
          : `<div class="grid h-52 w-full place-items-center font-serif text-6xl text-ink/25">${esc(item.name.slice(0, 1))}</div>`}
      </div>
      <div class="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-paper/80 p-3.5">
        <div>
          <p class="text-[11px] tracking-[0.12em] text-ink/50 uppercase">Harga di rak</p>
          <p class="mt-0.5 text-base font-medium text-ink tabular-nums">${rupiah(item.listPrice)}</p>
        </div>
        ${item.costPrice ? `<div>
          <p class="text-[11px] tracking-[0.12em] text-ink/50 uppercase">Ke butik</p>
          <p class="mt-0.5 text-base text-ink/80 tabular-nums">${rupiah(item.costPrice)}</p>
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
          ${state.confirmAction === 'cancel-stock' || state.confirmAction === 'cancel-return'
            ? confirmBox(state.confirmAction)
            : `<button class="btn-ghost" type="button" data-action="cancel-stock">Batal jual, kembali ke rak</button>
          <button class="btn-ghost" type="button" data-action="cancel-return">Batal jual, kembalikan ke butik</button>`}
        </div>` : ''}
      ${staff ? photoButton(item) : ''}
    </article>`
  }

  function confirmBox(action) {
    return `<div class="rounded-[1.2rem] border border-petal bg-blush/60 p-3.5 text-sm">
      <p class="font-medium">${CONFIRM_TEXT[action]}</p>
      <div class="mt-3 flex gap-2">
        <button class="btn flex-1" type="button" data-confirm-action="${action}" ${state.busy ? 'disabled' : ''}>Ya, lanjutkan</button>
        <button class="btn-ghost flex-1" type="button" data-cancel-confirm>Batal</button>
      </div>
    </div>`
  }

  function sellBox(item) {
    return `<form data-form="sell">
      <label class="text-sm">Harga laku
        <input class="field mt-1 text-lg" name="soldPrice" inputmode="numeric" data-money value="${plainAmount(item.listPrice)}" required />
      </label>
      <button class="btn-sell sticky bottom-0 mt-3" type="submit" ${state.busy ? 'disabled' : ''}>Catat laku</button>
    </form>
    <button class="link mt-4 text-sm" type="button" data-more>${state.more ? 'Sembunyikan' : 'Kembalikan atau rusak'}</button>
    ${state.more ? `<div class="mt-3 grid gap-3">
      ${state.confirmAction === 'return' ? confirmBox('return') : '<button class="btn-ghost" type="button" data-action="return">Kembalikan ke butik, tanpa uang</button>'}
      <form data-form="damage" class="rounded-[1.2rem] border border-line bg-blush/40 p-3.5">
        <p class="text-sm font-medium">Rusak, ganti ke butik</p>
        <input class="field mt-2" name="amount" inputmode="numeric" data-money placeholder="Nominal ganti" value="${plainAmount(item.costPrice)}" />
        <input class="field mt-2" name="note" placeholder="Catatan" />
        <label class="btn-ghost mt-2 w-full">${state.damageFile ? 'Ganti foto kerusakan' : 'Foto kerusakan'}
          <input class="hidden" data-damage-file type="file" accept="image/jpeg,image/png,image/webp" capture="environment" />
        </label>
        ${state.damagePreview ? `<div class="mt-2 flex items-center gap-2.5 rounded-[1rem] bg-card p-2">
          <img src="${state.damagePreview}" alt="Foto kerusakan" class="size-12 shrink-0 rounded-lg object-cover" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-medium">${esc(state.damageFile?.name || 'Foto terpilih')}</p>
            <button class="link text-xs" type="button" data-clear-damage-photo>Hapus foto</button>
          </div>
        </div>` : ''}
        ${state.confirmDamage ? `<div class="mt-3 rounded-[1rem] border border-petal bg-card p-3 text-sm">
          <p class="font-medium">Yakin tandai barang ini rusak?</p>
          <div class="mt-2 flex gap-2">
            <button class="btn flex-1" type="submit">Ya, tandai rusak</button>
            <button class="btn-ghost flex-1" type="button" data-cancel-damage>Batal</button>
          </div>
        </div>` : '<button class="btn mt-3 w-full" type="submit">Tandai rusak</button>'}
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
      <button class="scrim" type="button" data-cancel-add aria-label="Tutup"></button>
      <form class="sheet z-40" data-form="add">
        <div class="grabber"></div>
        <p class="eyebrow">Masuk rak</p>
        <h2 class="page-title text-[2.2rem]">Barang <em>baru</em></h2>
        <p class="mt-1 text-sm text-muted">Foto boleh nanti.</p>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <label class="btn-ghost">Galeri<input class="hidden" data-file type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <label class="btn-ghost">Kamera<input class="hidden" data-file type="file" accept="image/jpeg,image/png,image/webp" capture="environment" /></label>
        </div>
        ${state.preview ? `<img src="${state.preview}" alt="" class="mt-3 h-52 w-full rounded-[1.2rem] object-cover" />` : ''}
        <label class="mt-4 block text-sm">Butik
          <select class="field mt-1" name="boutiqueId" required>
            <option value="">Pilih butik</option>
            ${state.boutiques.map((row) => `<option value="${row.id}">${esc(row.name)}</option>`).join('')}
          </select>
        </label>
        <label class="mt-3 block text-sm">Nama
          <input class="field mt-1" name="name" placeholder="Opsional" />
        </label>
        <label class="mt-3 block text-sm">Harga jual
          <input class="field mt-1" name="listPrice" inputmode="numeric" data-money required />
        </label>
        <label class="mt-3 block text-sm ${needsCost ? '' : 'hidden'}" data-cost>Harga ke butik
          <input class="field mt-1" name="costPrice" inputmode="numeric" data-money ${needsCost ? 'required' : ''} />
        </label>
        <label class="mt-3 block text-sm">Catatan
          <textarea class="field mt-1 min-h-[4.5rem] resize-y" name="note" maxlength="500" placeholder="Ukuran, warna, atau kondisi (opsional)"></textarea>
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
      resetDetail()
      state.toast = ''
      await list.reset()
      return
    }
    const cardButton = event.target.closest('[data-item]')
    if (cardButton) {
      state.selectedId = cardButton.dataset.item
      resetDetail()
      state.toast = ''
      render()
      return
    }
    if (event.target.closest('[data-close]')) {
      state.selectedId = ''
      resetDetail()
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
      keepDamageDraft(event.target, () => { state.confirmDamage = false })
      return
    }
    if (event.target.closest('[data-clear-damage-photo]')) {
      keepDamageDraft(event.target, clearDamagePhoto)
      return
    }
    const confirm = event.target.closest('[data-confirm-action]')
    if (confirm) {
      await run(confirm.dataset.confirmAction)
      return
    }
    const action = event.target.closest('[data-action]')
    if (action) {
      state.confirmAction = action.dataset.action
      render()
    }
  }

  function onChange(event) {
    if (event.target.matches('[data-boutique-filter]')) {
      state.boutiqueId = event.target.value
      state.selectedId = ''
      resetDetail()
      list.reset()
      return
    }
    if (event.target.matches('[data-damage-file]')) {
      const file = event.target.files?.[0]
      if (!file) return
      keepDamageDraft(event.target, () => {
        clearDamagePhoto()
        state.damageFile = file
        state.damagePreview = URL.createObjectURL(file)
      })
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
    await guard(form, async () => {
      if (form.dataset.form === 'sell') await run('sell', amountValue(new FormData(form).get('soldPrice')))
      if (form.dataset.form === 'damage') {
        if (state.confirmDamage) await run('damage', form)
        else keepDamageDraft(form, () => { state.confirmDamage = true })
      }
      if (form.dataset.form === 'add') await createItem(form)
    })
  }

  async function createItem(form) {
    state.busy = true
    state.error = ''
    try {
      const body = new FormData(form)
      if (!body.get('name')?.trim()) body.delete('name')
      if (!body.get('note')?.trim()) body.delete('note')
      body.set('listPrice', amountValue(body.get('listPrice')))
      const cost = amountValue(body.get('costPrice'))
      if (cost) body.set('costPrice', cost)
      else body.delete('costPrice')
      if (state.file) body.set('photo', state.file)
      else body.delete('photo')
      await api('/api/items', { method: 'POST', body })
      closeAdd()
      state.toast = 'Masuk rak.'
      state.status = 'IN_STOCK'
      state.busy = false
      await list.reset()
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
    if (!item || state.busy) return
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
        resetDetail()
      } else if (action === 'return') {
        await api(`/api/items/${item.id}/return`, { method: 'POST' })
        state.toast = 'Dikembalikan ke butik.'
        state.selectedId = ''
        resetDetail()
      } else if (action === 'cancel-stock' || action === 'cancel-return') {
        await api(`/api/items/${item.id}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ disposition: action === 'cancel-stock' ? 'RESTOCK' : 'RETURN_TO_BOUTIQUE' }),
        })
        state.toast = 'Penjualan dibatalkan.'
        state.selectedId = ''
        resetDetail()
      } else if (action === 'damage') {
        const data = new FormData(extra)
        const body = new FormData()
        if (amountValue(data.get('amount'))) body.append('amount', amountValue(data.get('amount')))
        if (data.get('note')) body.append('note', data.get('note'))
        if (state.damageFile) body.append('photo', state.damageFile)
        await api(`/api/items/${item.id}/damage`, { method: 'POST', body })
        state.toast = 'Ditandai rusak.'
        state.selectedId = ''
        resetDetail()
      }
      state.busy = false
      await list.refresh()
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
      await list.refresh()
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

  /** Re-renders the detail panel while keeping what was typed into the damage form. */
  function keepDamageDraft(from, change) {
    const form = from.closest('form')
    const draft = form ? { amount: form.elements.amount?.value, note: form.elements.note?.value } : {}
    change()
    render()
    root.querySelectorAll('[data-form="damage"]').forEach((target) => {
      if (draft.amount !== undefined) target.elements.amount.value = draft.amount
      if (draft.note !== undefined) target.elements.note.value = draft.note
    })
  }

  function clearDamagePhoto() {
    if (state.damagePreview) URL.revokeObjectURL(state.damagePreview)
    state.damageFile = null
    state.damagePreview = ''
  }

  function resetDetail() {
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
    unbind()
    if (state.preview) URL.revokeObjectURL(state.preview)
    clearDamagePhoto()
    root.replaceChildren()
  }
}
