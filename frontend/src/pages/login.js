import { login } from '../api'
import { esc } from '../format'

export function mountLogin(root, go) {
  root.innerHTML = `
    <div class="grid min-h-screen lg:grid-cols-2">
      <section class="hidden flex-col justify-between bg-ink px-12 py-12 text-stone-100 lg:flex">
        <p class="text-xs tracking-[0.22em] uppercase text-stone-400">Catatan titipan</p>
        <div>
          <h1 class="font-serif text-6xl leading-[0.95]">Rak yang langsung bisa dijual.</h1>
          <p class="mt-5 max-w-md text-stone-300">Foto, harga, lalu satu ketukan saat barang laku.</p>
        </div>
        <p class="text-sm text-stone-500">Reseller Butik</p>
      </section>
      <form class="flex flex-col justify-center px-6 py-16" data-login>
        <p class="font-serif text-4xl lg:hidden">Butik</p>
        <h2 class="mt-3 font-serif text-3xl">Masuk</h2>
        <label class="mt-8 block text-sm">Nama pengguna
          <input class="field mt-1" name="username" autocomplete="username" required />
        </label>
        <label class="mt-4 block text-sm">Kata sandi
          <input class="field mt-1" name="password" type="password" autocomplete="current-password" required />
        </label>
        <p data-error class="mt-4 hidden text-sm text-rose-700"></p>
        <button class="btn mt-6" type="submit">Masuk</button>
      </form>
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
  return () => {}
}
