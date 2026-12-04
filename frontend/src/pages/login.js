import { login } from '../api'
import { bow, brandMark } from '../brand'

const FEATURES = [
  { tone: 'tone-latte', icon: '✿', title: 'Stok titipan', text: 'Foto, harga, dan butik asalnya. Cari barang mana pun dalam satu ketikan.' },
  { tone: 'tone-blush', icon: '♡', title: 'Laku sekali ketuk', text: 'Harga sudah terisi. Tekan catat laku, selesai — bahkan dari HP di kasir.' },
  { tone: 'tone-sage', icon: '✦', title: 'Hak butik otomatis', text: 'Harga modal atau bagi hasil, terhitung sendiri setiap barang laku.' },
  { tone: 'tone-lilac', icon: '❀', title: 'Uang yang jelas', text: 'Kas, laba, pengeluaran, dan sisa hutang ke butik dalam satu halaman.' },
]

const STEPS = [
  ['Titip masuk', 'Foto barang dari butik dan pasang harga jual.'],
  ['Barang laku', 'Ketuk barangnya, catat laku. Hak butik langsung tercatat.'],
  ['Bayar butik', 'Lihat sisa hutang tiap butik, bayar, dan semuanya rapi.'],
]

export function mountLogin(root, go) {
  root.innerHTML = `
    <div class="landing">
      <header class="mx-auto flex max-w-6xl items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] lg:px-10 lg:pt-8">
        ${brandMark()}
        <nav class="flex items-center gap-5 text-sm">
          <a href="#fitur" class="hidden text-muted hover:text-ink sm:inline">Fitur</a>
          <a href="#cara" class="hidden text-muted hover:text-ink sm:inline">Cara kerja</a>
          <a href="#masuk" class="btn-ghost min-h-10 px-4 lg:hidden">Masuk</a>
        </nav>
      </header>

      <section class="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:px-10 lg:pt-14 lg:pb-20">
        <div>
          <span class="landing-pill"><span class="text-rose">✦</span> Untuk reseller butik titipan</span>
          <h1 class="landing-title mt-5 text-[3.6rem] sm:text-7xl lg:text-[6.2rem]">Rak rapi,<br><em>hati</em> tenang.</h1>
          <p class="mt-5 max-w-md text-[1.05rem] leading-relaxed text-muted">Catat barang titipan, penjualan, dan pembayaran ke butik langsung dari HP. Tanpa buku, tanpa hitung manual.</p>
          <ul class="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li class="flex items-center gap-2"><span class="text-rose">♡</span> Foto barang</li>
            <li class="flex items-center gap-2"><span class="text-rose">♡</span> Hak butik otomatis</li>
            <li class="flex items-center gap-2"><span class="text-rose">♡</span> Laporan kas</li>
          </ul>
          <div class="landing-stage mt-10 hidden lg:block" aria-hidden="true">
            <div class="landing-polaroid left-0 top-4 -rotate-6">
              <div class="look grid place-items-center"><span class="font-serif text-5xl italic text-rose/40">D</span></div>
              <p class="mt-2 font-serif text-xl leading-none">Dress Linen</p>
              <p class="mt-1 text-xs text-muted">Rp 350.000</p>
            </div>
            <div class="landing-polaroid left-44 top-0 rotate-3">
              <div class="look grid place-items-center" style="background:linear-gradient(160deg,#ece4f3,#e2d8ea)"><span class="font-serif text-5xl italic text-ink/25">B</span></div>
              <p class="mt-2 font-serif text-xl leading-none">Blouse Renda</p>
              <p class="mt-1 text-xs text-muted">Rp 185.000</p>
            </div>
            <div class="landing-float left-[23.5rem] top-36">
              <p class="text-[0.7rem] font-semibold text-moss">✓ Tercatat laku</p>
              <p class="mt-0.5 font-serif text-2xl leading-none">+Rp 185.000</p>
            </div>
            <div class="landing-float left-[15rem] top-[17.5rem] [animation-delay:-3s]">
              <p class="text-[0.7rem] font-semibold text-muted">Hak butik</p>
              <p class="mt-0.5 font-serif text-2xl leading-none">Rp 129.500</p>
            </div>
          </div>
        </div>

        <div id="masuk" class="scroll-mt-6 lg:sticky lg:top-10">
          <form class="login-card" data-login>
            <div class="flex items-center gap-3">
              ${bow('login-bow')}
              <p class="script text-[2.4rem] leading-none text-rose">halo</p>
            </div>
            <h2 class="landing-title mt-3 text-5xl">Masuk</h2>
            <p class="mt-2 text-sm text-muted">Pakai akun yang diberikan pemilik toko.</p>
            <label class="mt-6 block text-sm font-medium">Nama pengguna
              <input class="field mt-1.5" name="username" autocomplete="username" autocapitalize="none" required />
            </label>
            <label class="mt-4 block text-sm font-medium">Kata sandi
              <input class="field mt-1.5" name="password" type="password" autocomplete="current-password" required />
            </label>
            <p data-error class="alert mt-4 hidden"></p>
            <button class="btn mt-6 w-full" type="submit">Masuk <span aria-hidden="true">→</span></button>
            <p class="mt-4 text-center text-xs text-muted">Lupa kata sandi? Minta pemilik toko untuk reset.</p>
          </form>
        </div>
      </section>

      <section id="fitur" class="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 lg:px-10">
        <p class="eyebrow">Fitur</p>
        <h2 class="landing-title mt-3 max-w-xl text-5xl lg:text-6xl">Semua yang butuh dicatat, <em>tanpa ribet.</em></h2>
        <div class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          ${FEATURES.map((feature) => `
            <article class="${feature.tone} feature">
              <span class="feature-icon" aria-hidden="true">${feature.icon}</span>
              <h3 class="mt-4 font-serif text-[1.7rem] leading-none">${feature.title}</h3>
              <p class="mt-2 text-sm leading-relaxed text-ink/70">${feature.text}</p>
            </article>`).join('')}
        </div>
      </section>

      <section id="cara" class="gingham scroll-mt-6 border-y border-line">
        <div class="mx-auto max-w-6xl px-5 py-16 lg:px-10">
          <p class="eyebrow">Cara kerja</p>
          <div class="mt-8 grid gap-8 md:grid-cols-3">
            ${STEPS.map(([title, text], index) => `
              <div>
                <p class="step-number">0${index + 1}</p>
                <h3 class="mt-3 text-lg font-semibold">${title}</h3>
                <p class="mt-1.5 text-sm leading-relaxed text-muted">${text}</p>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <footer class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm text-muted lg:px-10">
        ${brandMark()}
        <p>Dicatat dengan rapi, dibayar dengan tenang.</p>
        <a href="#masuk" class="link">Masuk ke butik →</a>
      </footer>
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
