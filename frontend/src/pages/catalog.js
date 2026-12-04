import { brandMark } from '../brand'
import { esc } from '../format'
import { bindList, createList, emptyState, pager, searchBox } from '../list'
import { followBand, loadShop, productCard, socialLinks } from '../storefront'

/* Quick filters are just searches on the item name, so they work without a category column. */
const KINDS = ['Dress', 'Blouse', 'Rok', 'Cardigan', 'Kemeja', 'Tas']

/** Public stock list for customers: no login, only what is on the rack right now. */
export function mountCatalog(root, go) {
  let shop = null
  const list = createList({ path: '/api/public/items', size: 24, onChange: renderResults })
  root.innerHTML = `
    <div class="landing">
      <p class="landing-bar px-5 py-2.5 text-center">Stok selalu terbaru <span class="text-rose">✦</span> yang tampil di sini masih ada di rak</p>
      <header class="border-b border-[#ecebe8]">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-10">
          <a href="/" data-go>${brandMark()}</a>
          <div class="flex items-center gap-3">
            <div data-social-top class="hidden sm:block"></div>
            <a href="/login" data-go class="btn-line">Masuk</a>
          </div>
        </div>
      </header>

      <section data-list-anchor class="mx-auto max-w-7xl scroll-mt-4 px-5 pt-10 pb-16 lg:px-10 lg:pt-14">
        <p class="landing-kicker">Katalog</p>
        <div class="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h1 class="landing-title text-[3.2rem] sm:text-7xl">Ada di rak <em>hari ini.</em></h1>
          ${searchBox(list, { placeholder: 'Cari dress, blouse, tas…', className: 'w-full sm:w-80' })}
        </div>
        <div class="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" data-kinds></div>
        <div data-results class="mt-8"></div>
      </section>

      <div data-follow></div>

      <footer class="bg-[#161212] text-white/70">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm lg:px-10">
          <span class="text-white">${brandMark()}</span>
          <div data-social-footer></div>
          <a href="/login" data-go class="text-white/60 hover:text-white">Masuk untuk staf →</a>
        </div>
      </footer>
    </div>
  `
  const unbind = bindList(root, list)
  const results = root.querySelector('[data-results]')

  function renderKinds() {
    const active = list.state.q.toLowerCase()
    root.querySelector('[data-kinds]').innerHTML = ['Semua', ...KINDS].map((kind) => {
      const value = kind === 'Semua' ? '' : kind
      return `<button class="chip shrink-0" type="button" data-kind="${value}" aria-pressed="${active === value.toLowerCase()}">${kind}</button>`
    }).join('')
  }

  function renderResults() {
    renderKinds()
    const { items, loaded, loading, error } = list.state
    results.classList.toggle('is-loading', loading && loaded)
    if (!loaded) {
      results.innerHTML = `<div class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">${'<div><div class="landing-photo aspect-[3/4] animate-pulse"></div><div class="mt-3 h-4 w-2/3 bg-[#efedea]"></div></div>'.repeat(8)}</div>`
      return
    }
    if (error) {
      results.innerHTML = `<p class="alert">${esc(error)}</p>`
      return
    }
    if (!items.length) {
      results.innerHTML = `<div class="border border-dashed border-[#dedad6] px-6 py-16 text-center">${emptyState(list, {
        noun: 'barang',
        empty: '<p class="font-serif text-3xl italic">Rak sedang diisi ulang.</p><p class="mt-2 text-sm text-muted">Ikuti media sosial kami untuk tahu kapan stok baru masuk.</p>',
      })}</div>`
      return
    }
    results.innerHTML = `
      <div class="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        ${items.map((item) => productCard(item, shop)).join('')}
      </div>
      ${pager(list, { noun: 'barang' })}`
  }

  function onClick(event) {
    const kind = event.target.closest('[data-kind]')
    if (kind) {
      list.state.q = kind.dataset.kind
      root.querySelector('[data-list-search]').value = kind.dataset.kind
      list.reset()
      return
    }
    const link = event.target.closest('[data-go]')
    if (link) {
      event.preventDefault()
      go(link.getAttribute('href'))
    }
  }
  root.addEventListener('click', onClick)

  loadShop().then((value) => {
    shop = value
    root.querySelector('[data-social-top]').innerHTML = socialLinks(shop, { className: 'icons-only' })
    root.querySelector('[data-social-footer]').innerHTML = socialLinks(shop, { className: 'on-dark' })
    root.querySelector('[data-follow]').innerHTML = followBand(shop)
    if (list.state.loaded) renderResults()
  })
  list.load()

  return () => {
    unbind()
    root.removeEventListener('click', onClick)
  }
}
