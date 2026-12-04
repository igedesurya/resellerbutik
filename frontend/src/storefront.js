import { api } from './api'
import { esc, rupiah } from './format'

/* Shared pieces of the public shop window: the landing's "Baru masuk rak" row and /katalog. */

let shopPromise = null

/** Shop name and contacts from the server (cached for the visit). Never throws. */
export function loadShop() {
  shopPromise ||= api('/api/public/shop').catch(() => ({ name: 'Butik', whatsapp: null, instagram: null, tiktok: null, shopee: null }))
  return shopPromise
}

export function photoUrl(photoId) {
  return `/api/public/photos/${encodeURIComponent(photoId)}`
}

export function whatsappUrl(shop, item) {
  if (!shop?.whatsapp) return ''
  const text = item
    ? `Halo ${shop.name}, saya tertarik dengan ${item.name} (${rupiah(item.price)}). Masih ada?`
    : `Halo ${shop.name}, saya mau tanya stok.`
  return `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`
}

const ICONS = {
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.5 3h2.6c.3 2.1 1.6 3.6 3.9 3.9v2.7c-1.5 0-2.8-.4-3.9-1.1v6.3a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.8a2.9 2.9 0 1 0 2.1 2.7z"/></svg>`,
  shopee: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4.5 8h15l-1 11.2a1.6 1.6 0 0 1-1.6 1.3H7.1a1.6 1.6 0 0 1-1.6-1.3z" stroke-linejoin="round"/><path d="M8.8 8a3.2 3.2 0 0 1 6.4 0"/><path d="M13.9 11.6c-.4-.5-1.1-.8-1.9-.8-1 0-1.8.6-1.8 1.4 0 1.9 3.9 1.1 3.9 3.1 0 .9-.9 1.5-2 1.5-.9 0-1.7-.4-2.1-1" stroke-linecap="round"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6z" stroke-linejoin="round"/><path d="M9.2 8.6c.2-.4.5-.4.8-.4l.5.1.8 1.8c.1.2 0 .4-.1.6l-.5.6c.5 1 1.3 1.8 2.4 2.4l.6-.6c.2-.2.4-.2.6-.1l1.7.8c.1.3 0 .9-.4 1.2-.5.4-1.3.6-2.5.1a8 8 0 0 1-4-4c-.5-1.1-.3-1.9.1-2.5z" fill="currentColor" stroke="none"/></svg>`,
}

/** Links to the shop's Instagram, TikTok, Shopee and WhatsApp, so customers can follow new stock. Empty when none are set. */
export function socialLinks(shop, { className = '' } = {}) {
  const links = [
    shop?.instagram && { href: `https://instagram.com/${shop.instagram}`, label: 'Instagram', handle: `@${shop.instagram}`, icon: ICONS.instagram },
    shop?.tiktok && { href: `https://www.tiktok.com/@${shop.tiktok}`, label: 'TikTok', handle: `@${shop.tiktok}`, icon: ICONS.tiktok },
    shop?.shopee && { href: `https://shopee.co.id/${shop.shopee}`, label: 'Shopee', handle: 'Shopee', icon: ICONS.shopee },
    shop?.whatsapp && { href: whatsappUrl(shop), label: 'WhatsApp', handle: 'Chat', icon: ICONS.whatsapp },
  ].filter(Boolean)
  if (!links.length) return ''
  return `<div class="flex flex-wrap items-center gap-2 ${className}">
    ${links.map((link) => `<a class="social" href="${esc(link.href)}" target="_blank" rel="noopener noreferrer" aria-label="${link.label} ${esc(link.handle)}">${link.icon}<span>${esc(link.handle)}</span></a>`).join('')}
  </div>`
}

/** A product card: photo, name, price, and a WhatsApp button when the shop has a number. */
export function productCard(item, shop) {
  const ask = whatsappUrl(shop, item)
  return `<article class="product">
    <div class="landing-photo">
      <img src="${photoUrl(item.photoId)}" alt="${esc(item.name)}" loading="lazy" />
      <span class="product-badge">Siap jual</span>
    </div>
    <h3 class="mt-3 font-serif text-[1.4rem] leading-none">${esc(item.name)}</h3>
    <p class="mt-1.5 text-sm font-medium tabular-nums">${rupiah(item.price)}</p>
    ${ask ? `<a class="btn-line mt-3 w-full gap-2" href="${esc(ask)}" target="_blank" rel="noopener noreferrer">${ICONS.whatsapp}Tanya</a>` : ''}
  </article>`
}

/** The "follow us" band shown under the catalog and on the landing. */
export function followBand(shop) {
  const links = socialLinks(shop, { className: 'mt-6 justify-center' })
  if (!links) return ''
  return `<section class="landing-grey">
    <div class="mx-auto max-w-3xl px-5 py-14 text-center">
      <p class="landing-kicker">Ikuti kami</p>
      <h2 class="landing-title mt-3 text-4xl sm:text-5xl">Stok baru, <em>duluan tahu.</em></h2>
      <p class="mt-3 text-sm text-muted">Barang baru masuk hampir setiap hari. Ikuti media sosial kami untuk lihat update terbaru${shop.shopee ? ', atau belanja juga lewat Shopee' : ''}.</p>
      ${links}
    </div>
  </section>`
}
