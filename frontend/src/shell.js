import { esc, roleLabel } from './format'

function links(user) {
  if (!user) return []
  if (user.role === 'BOUTIQUE') {
    return [
      { href: '/', label: 'Ringkasan' },
      { href: '/barang', label: 'Barang' },
      { href: '/pembayaran', label: 'Bayar' },
    ]
  }
  const items = [
    { href: '/', label: 'Hari ini' },
    { href: '/barang', label: 'Barang' },
    { href: '/uang', label: 'Uang' },
  ]
  if (user.role === 'OWNER') {
    items.push({ href: '/butik', label: 'Butik' }, { href: '/staf', label: 'Staf' })
  }
  return items
}

export function renderShell(root, user) {
  const nav = links(user).map((item) => `
    <a href="${item.href}" data-nav class="nav-link rounded-full px-3 py-2 text-sm text-stone-300 hover:bg-white/10 hover:text-white">${item.label}</a>
  `).join('')
  const tabs = links(user).map((item) => `
    <a href="${item.href}" data-nav class="nav-link flex min-h-14 flex-1 items-center justify-center text-xs text-stone-500">${item.label}</a>
  `).join('')
  root.innerHTML = `
    <div class="min-h-screen lg:grid lg:grid-cols-[220px_1fr]">
      <aside class="hidden bg-ink text-stone-100 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div class="px-5 py-6">
          <p class="font-serif text-3xl leading-none">Butik</p>
          <p class="mt-2 text-xs tracking-[0.16em] text-stone-400 uppercase">Titipan</p>
        </div>
        <nav class="flex flex-col gap-1 px-3">${nav}</nav>
        <div class="mt-auto border-t border-white/10 px-5 py-5">
          <p class="text-sm">${esc(user.name)}</p>
          <p class="text-xs text-stone-400">${roleLabel[user.role]}</p>
          <button class="mt-3 text-sm text-stone-300 underline" type="button" data-logout>Keluar</button>
        </div>
      </aside>
      <div class="min-w-0">
        <header class="flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden">
          <p class="font-serif text-2xl leading-none">Butik</p>
          <button class="btn-ghost" type="button" data-logout>Keluar</button>
        </header>
        <main id="page" class="mx-auto w-full max-w-6xl px-4 pb-28 lg:px-8 lg:py-8 lg:pb-10"></main>
      </div>
    </div>
    <nav class="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">${tabs}</nav>
  `
}

export function setActive(path) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    const on = link.getAttribute('href') === path
    link.classList.toggle('bg-white/10', on && link.closest('aside'))
    link.classList.toggle('text-white', on && link.closest('aside'))
    link.classList.toggle('font-semibold', on)
    link.classList.toggle('text-ink', on && !link.closest('aside'))
    if (on) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}
