import { login } from '../api'

export function mountLogin(root, go) {
  root.innerHTML = `
    <div class="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section class="landing-art hidden flex-col justify-between px-14 py-12 lg:flex">
        <span class="halo" style="width:34rem;height:34rem;right:-12rem;top:-10rem"></span>
        <span class="halo" style="width:22rem;height:22rem;left:-8rem;bottom:-6rem"></span>
        <span class="arch" style="width:11rem;height:15rem;right:3rem;bottom:-1px"></span>
        <span class="arch" style="width:7rem;height:9.5rem;right:14.5rem;bottom:-1px;opacity:.7"></span>

        <p class="relative font-serif text-3xl italic">Butik<span class="text-rose">.</span></p>
        <div class="relative max-w-lg pb-24">
          <p class="eyebrow">Catatan titipan</p>
          <h1 class="mt-5 font-serif text-[clamp(3.2rem,5.2vw,4.6rem)] leading-[0.92] tracking-[-0.02em]">
            Rak yang cantik,<br /><em class="text-rose">catatan yang rapi.</em>
          </h1>
          <p class="mt-6 max-w-sm text-[1.02rem] leading-relaxed text-muted">
            Foto, harga, lalu satu ketukan saat barang laku. Hak butik terhitung sendiri.
          </p>
          <ul class="mt-9 flex flex-wrap gap-2 text-sm">
            <li class="rounded-full bg-white/70 px-4 py-2">Stok titipan</li>
            <li class="rounded-full bg-white/70 px-4 py-2">Penjualan</li>
            <li class="rounded-full bg-white/70 px-4 py-2">Bayar butik</li>
          </ul>
        </div>
        <p class="relative text-xs tracking-[0.24em] text-muted uppercase">Reseller Butik</p>
      </section>

      <div class="flex flex-col">
        <div class="landing-art relative px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-14 lg:hidden">
          <span class="halo" style="width:16rem;height:16rem;right:-6rem;top:-6rem"></span>
          <span class="arch" style="width:6.5rem;height:9rem;right:1.5rem;bottom:-1px"></span>
          <p class="relative font-serif text-3xl italic">Butik<span class="text-rose">.</span></p>
          <h1 class="relative mt-8 max-w-[13.5rem] font-serif text-[2.4rem] leading-[0.95]">
            Rak yang cantik, <em class="text-rose">catatan yang rapi.</em>
          </h1>
        </div>

        <form class="relative -mt-6 flex flex-1 flex-col justify-center rounded-t-[1.8rem] bg-paper px-6 pt-10 pb-16 lg:mt-0 lg:rounded-none lg:px-16" data-login>
          <div class="mx-auto w-full max-w-sm">
            <p class="eyebrow">Selamat datang</p>
            <h2 class="page-title">Masuk ke <em>butik</em></h2>
            <p class="mt-3 text-sm text-muted">Pakai akun yang diberikan pemilik toko.</p>
            <label class="mt-8 block text-sm">Nama pengguna
              <input class="field mt-1.5" name="username" autocomplete="username" required />
            </label>
            <label class="mt-4 block text-sm">Kata sandi
              <input class="field mt-1.5" name="password" type="password" autocomplete="current-password" required />
            </label>
            <p data-error class="alert mt-4 hidden"></p>
            <button class="btn mt-7 w-full" type="submit">Masuk</button>
            <p class="mt-8 text-center text-xs text-muted"><span class="sparkle">✦</span>&nbsp; Dicatat dengan rapi, dibayar dengan tenang</p>
          </div>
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
      error.textContent = err.message
      error.classList.remove('hidden')
      button.disabled = false
    }
  })
  return () => {}
}
