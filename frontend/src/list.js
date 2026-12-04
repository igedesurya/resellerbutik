import { api, withQuery } from './api'
import { esc } from './format'

/**
 * One paged, server-searched list. Every list page uses this instead of loading everything.
 *
 * The backend contract is the same for every endpoint:
 *   GET path?q=&page=&size=&...filters  ->  { items, page, size, totalItems, totalPages, hasNext }
 *
 *   const list = createList({
 *     path: '/api/items',
 *     params: () => ({ status: state.status }),   // extra filters, read on every load
 *     onChange: () => renderResults(),            // called on loading, data and errors
 *   })
 *   bindList(root, list)  // wires [data-list-search] inputs and [data-list-page] buttons
 *   list.load()
 */
export function createList({ path, size = 24, params = () => ({}), onChange = () => {}, debounce = 300 }) {
  const state = {
    q: '',
    page: 0,
    size,
    items: [],
    totalItems: 0,
    totalPages: 0,
    hasNext: false,
    loading: false,
    loaded: false,
    error: '',
  }
  let timer = 0
  let seq = 0

  async function load() {
    const id = ++seq
    state.loading = true
    onChange(state)
    try {
      const res = await api(withQuery(path, { ...params(), q: state.q, page: state.page, size: state.size }))
      if (id !== seq) return
      // A delete/filter can leave us past the last page: step back once.
      if (res.items.length === 0 && res.page > 0 && res.totalPages > 0) {
        state.page = res.totalPages - 1
        return load()
      }
      Object.assign(state, {
        items: res.items,
        page: res.page,
        totalItems: res.totalItems,
        totalPages: res.totalPages,
        hasNext: res.hasNext,
        error: '',
      })
    } catch (err) {
      if (id !== seq) return
      state.error = err.message
    }
    state.loading = false
    state.loaded = true
    onChange(state)
  }

  return {
    state,
    load,
    /** Reload the current page (after a create/update). */
    refresh: load,
    /** Back to page 1, e.g. after a filter change. */
    reset() {
      state.page = 0
      return load()
    },
    search(q) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (q.trim() === state.q) return
        state.q = q.trim()
        state.page = 0
        load()
      }, debounce)
    },
    goTo(page) {
      if (page < 0 || (state.totalPages && page >= state.totalPages) || page === state.page) return
      state.page = page
      load()
    },
    dispose() {
      clearTimeout(timer)
      seq++
    },
  }
}

/**
 * Wires a list to its controls inside `root` with event delegation, so results can be re-rendered
 * freely without losing the search box focus. Use `name` to tell several lists on one page apart.
 */
export function bindList(root, list, name = 'default') {
  const onInput = (event) => {
    const input = event.target.closest('[data-list-search]')
    if (input && input.dataset.listSearch === name) list.search(input.value)
  }
  const onClick = (event) => {
    const button = event.target.closest('[data-list-page]')
    if (!button || button.dataset.list !== name) return
    list.goTo(Number(button.dataset.listPage))
    button.closest('[data-list-anchor]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  root.addEventListener('input', onInput)
  root.addEventListener('click', onClick)
  return () => {
    root.removeEventListener('input', onInput)
    root.removeEventListener('click', onClick)
    list.dispose()
  }
}

export function searchBox(list, { placeholder = 'Cari…', name = 'default', className = '' } = {}) {
  return `<label class="search ${className}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4" stroke-linecap="round"/></svg>
    <input type="search" class="field" data-list-search="${name}" placeholder="${esc(placeholder)}" value="${esc(list.state.q)}" aria-label="${esc(placeholder)}" />
  </label>`
}

/** "Hal 2 dari 5" with previous/next. Renders only a count when everything fits on one page. */
export function pager(list, { name = 'default', noun = 'data' } = {}) {
  const { page, totalPages, totalItems, loading } = list.state
  const count = `<span class="text-muted">${totalItems.toLocaleString('id-ID')} ${esc(noun)}</span>`
  if (totalPages <= 1) return `<div class="pager">${count}</div>`
  return `<nav class="pager" aria-label="Halaman">
    <button class="btn-ghost" type="button" data-list="${name}" data-list-page="${page - 1}" ${page === 0 || loading ? 'disabled' : ''}>‹ Sebelumnya</button>
    <span class="text-center">Hal ${page + 1} dari ${totalPages}<br />${count}</span>
    <button class="btn-ghost" type="button" data-list="${name}" data-list-page="${page + 1}" ${!list.state.hasNext || loading ? 'disabled' : ''}>Berikutnya ›</button>
  </nav>`
}

/** Empty / no-results message that knows whether a search is active. */
export function emptyState(list, { empty, noun = 'data' }) {
  if (list.state.q) {
    return `<p class="font-serif text-2xl italic">Tidak ketemu</p>
      <p class="mt-1 text-sm text-muted">Tidak ada ${esc(noun)} untuk “${esc(list.state.q)}”.</p>`
  }
  return empty
}
