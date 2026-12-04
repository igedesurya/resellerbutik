import { esc, roleLabel } from './format'

const svg = (path) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`

const icons = {
  home: svg('<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  items: svg('<path d="M12 4.5a1.8 1.8 0 0 1 1.8 1.8c0 1-.8 1.4-1.8 2.2v1"/><path d="M12 9.5 3.6 15.6a1.2 1.2 0 0 0 .7 2.2h15.4a1.2 1.2 0 0 0 .7-2.2z"/>'),
  money: svg('<rect x="3.5" y="6" width="17" height="12" rx="3"/><circle cx="12" cy="12" r="2.4"/><path d="M7 9.5v.01M17 14.5v.01"/>'),
  shop: svg('<path d="M4.5 9.5 6 5h12l1.5 4.5"/><path d="M4.5 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M5.5 11.5V19h13v-7.5"/><path d="M10 19v-4h4v4"/>'),
  people: svg('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M16 14.3c2.2 0 3.9 1.4 4.5 3.9"/>'),
  pay: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
}

function links(user) {
  if (!user) return []
  if (user.role === 'BOUTIQUE') {
    return [
      { href: '/', label: 'Ringkasan', icon: icons.home },
      { href: '/barang', label: 'Barang', icon: icons.items },
      { href: '/pembayaran', label: 'Bayar', icon: icons.pay },
    ]
  }
  const items = [
    { href: '/', label: 'Hari ini', icon: icons.home },
    { href: '/barang', label: 'Barang', icon: icons.items },
    { href: '/uang', label: 'Uang', icon: icons.money },
  ]
  if (user.role === 'OWNER') {
    items.push(
      { href: '/butik', label: 'Butik', icon: icons.shop },
      { href: '/staf', label: 'Staf', icon: icons.people },
    )
  }
  return items
}

export function renderShell(root, user) {
  const nav = links(user).map((item) => `
    <a href="${item.href}" data-nav class="nav-link">${item.icon}<span>${item.label}</span></a>
  `).join('')
  const tabs = links(user).map((item) => `
    <a href="${item.href}" data-nav class="nav-link">${item.icon}<span>${item.label}</span></a>
  `).join('')
  const initial = esc((user.name || 'B').trim().slice(0, 1).toUpperCase())
  root.innerHTML = `
    <div class="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside class="hidden border-r border-line bg-blush/60 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div class="px-6 pt-8 pb-7">
          <p class="font-serif text-4xl leading-none italic">Butik<span class="text-rose">.</span></p>
          <p class="mt-2 text-[0.65rem] tracking-[0.28em] text-muted uppercase">Catatan titipan</p>
        </div>
        <nav class="flex flex-col gap-1 px-3">${nav}</nav>
        <div class="mt-auto px-4 pb-5">
          <div class="flex items-center gap-3 rounded-[1.2rem] bg-white/80 p-3">
            <span class="monogram">${initial}</span>
            <div class="min-w-0">
              <p class="truncate text-sm font-medium">${esc(user.name)}</p>
              <p class="text-xs text-muted">${roleLabel[user.role]}</p>
            </div>
          </div>
          <button class="link mt-3 ml-3 text-sm" type="button" data-logout>Keluar</button>
        </div>
      </aside>
      <div class="min-w-0">
        <header class="flex items-center justify-between px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-2 lg:hidden">
          <p class="font-serif text-3xl leading-none italic">Butik<span class="text-rose">.</span></p>
          <div class="flex items-center gap-2">
            <button class="btn-ghost min-h-10 px-3 text-sm" type="button" data-logout>Keluar</button>
            <span class="monogram" title="${esc(user.name)}">${initial}</span>
          </div>
        </header>
        <main id="page" class="mx-auto w-full max-w-6xl px-4 pt-4 pb-32 lg:px-10 lg:py-10 lg:pb-12"></main>
      </div>
    </div>
    <nav class="tabbar fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex overflow-hidden rounded-[1.6rem] border border-line bg-white/90 px-1 shadow-[0_14px_40px_-18px_rgba(140,63,85,0.45)] backdrop-blur-md lg:hidden">${tabs}</nav>
  `
}

export function setActive(path) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.getAttribute('href') === path) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}
