import { esc } from './format'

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
    <a href="${item.href}" data-nav class="nav-link text-[13px] tracking-[0.16em] text-ink/80 uppercase">${item.label}</a>
  `).join('')
  const tabs = links(user).map((item) => `
    <a href="${item.href}" data-nav class="nav-link flex min-h-14 flex-1 items-center justify-center text-[11px] tracking-[0.12em] text-ink/50 uppercase">${item.label}</a>
  `).join('')
  root.innerHTML = `
    <div class="min-h-screen bg-paper text-ink">
      ${user.role !== 'BOUTIQUE' ? '<p class="bg-[#c9899a] px-4 py-2 text-center text-[11px] tracking-[0.2em] text-white uppercase">Ketuk barang, lalu catat laku</p>' : ''}
      <header class="border-b border-line bg-paper">
        <div class="relative flex items-center justify-center px-4 py-4">
          <p class="font-serif text-5xl leading-none tracking-wide">Butik</p>
          <button class="absolute right-4 text-[11px] tracking-[0.16em] uppercase" type="button" data-logout>Keluar</button>
        </div>
        <nav class="hidden justify-center gap-8 border-t border-line py-3 lg:flex">${nav}</nav>
        <p class="pb-3 text-center text-xs text-ink/50 lg:hidden">${esc(user.name)}</p>
      </header>
      <main id="page" class="mx-auto w-full max-w-6xl px-4 py-8 pb-28 lg:px-8 lg:pb-12"></main>
    </div>
    <nav class="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">${tabs}</nav>
  `
}

export function setActive(path) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    const on = link.getAttribute('href') === path
    link.classList.toggle('text-ink', on)
    link.classList.toggle('underline', on)
    link.classList.toggle('underline-offset-8', on)
    link.classList.toggle('text-ink/50', !on && !link.closest('header'))
    if (on) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}
