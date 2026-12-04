import { login } from '../api'
import { esc } from '../format'

const bow = `
  <svg class="login-bow" viewBox="0 0 88 52" aria-hidden="true">
    <path fill="currentColor" d="M44 26c-9-16-32-18-36-6 7 2 16 9 20 16-9 2-18 9-20 16 11-2 25-9 36-9s25 7 36 9c-2-7-11-14-20-16 4-7 13-14 20-16-4-12-27-10-36 6z"/>
    <circle cx="44" cy="26" r="5.5" fill="#a33d62"/>
  </svg>
`

export function mountLogin(root, go) {
  const meta = document.querySelector('meta[name="theme-color"]')
  const previous = meta?.getAttribute('content')
  if (meta) meta.setAttribute('content', '#f8e4ea')

  root.innerHTML = `
    <div class="login">
      <section class="login-brand">
        <p class="text-xs tracking-[0.28em] uppercase text-white/80">Catatan titipan</p>
        <div>
          ${bow}
          <p class="login-script mt-6 text-white">halo</p>
          <h1 class="login-display mt-2 text-7xl leading-[0.9] text-white">Masuk ke<br><em>butikmu.</em></h1>
          <p class="mt-6 max-w-sm text-lg text-white/85">Foto, harga, lalu satu ketukan saat barang laku.</p>
        </div>
        <p class="login-display text-2xl italic text-white/80">“Pita kecil, rak yang rapi.”</p>
      </section>
      <div class="login-pane flex min-h-dvh flex-col justify-center px-5 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
        <div class="login-mobile-mark mb-6 flex items-center gap-3 text-[#e7a8bc] lg:hidden">
          ${bow}
          <div>
            <p class="login-script text-[2.6rem]">butik</p>
            <p class="text-xs tracking-[0.22em] text-[#a33d62] uppercase">Catatan titipan</p>
          </div>
        </div>
        <form class="login-card" data-login>
          <p class="text-xs tracking-[0.22em] text-[#c45b78] uppercase">Selamat datang</p>
          <h2 class="login-display mt-1 text-5xl leading-none">Masuk</h2>
          <p class="mt-2 text-sm text-[#8a6874]">Lanjutkan catatan titipanmu.</p>
          <label class="mt-6 block text-sm">Nama pengguna
            <input class="login-field mt-1" name="username" autocomplete="username" required />
          </label>
          <label class="mt-4 block text-sm">Kata sandi
            <input class="login-field mt-1" name="password" type="password" autocomplete="current-password" required />
          </label>
          <p data-error class="mt-4 hidden text-sm text-[#9a3048]"></p>
          <button class="login-submit mt-6" type="submit">Masuk</button>
        </form>
      </div>
    </div>
  `
  const form = root.querySelector('[data-login]')
  const error = root.querySelector('[data-error]')
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    error.classList.add('hidden')
    const data = new FormData(form)
    const button = form.querySelector('button')
    button.disabled = true
    try {
      await login(data.get('username'), data.get('password'))
      go('/')
    } catch (err) {
      error.textContent = esc(err.message)
      error.classList.remove('hidden')
      button.disabled = false
    }
  })
  return () => {
    if (meta && previous) meta.setAttribute('content', previous)
  }
}
