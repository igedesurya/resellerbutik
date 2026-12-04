/** The bow mark, shared by the landing page and the app shell. */
export function bow(className = 'brand-bow') {
  return `<svg class="${className}" viewBox="0 0 88 52" aria-hidden="true">
    <path fill="currentColor" d="M44 26c-9-16-32-18-36-6 7 2 16 9 20 16-9 2-18 9-20 16 11-2 25-9 36-9s25 7 36 9c-2-7-11-14-20-16 4-7 13-14 20-16-4-12-27-10-36 6z"/>
    <circle cx="44" cy="26" r="5.5" fill="#b8456a"/>
  </svg>`
}

export function brandMark() {
  return `<span class="brand">${bow()}<span class="brand-name">Butik</span></span>`
}
