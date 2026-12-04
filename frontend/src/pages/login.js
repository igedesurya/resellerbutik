import { api, login } from '../api'
import { bow, brandMark } from '../brand'
import { followBand, loadShop, productCard, socialLinks } from '../storefront'

/* Shown only until real stock loads, or when the rack is empty. Free Unsplash photos in public/landing. */
const SAMPLES = [
  { photo: '/landing/dress.jpg', name: 'Dress Renda Krem', price: 'Rp 285.000' },
  { photo: '/landing/set.jpg', name: 'Set Kulot Linen', price: 'Rp 320.000' },
  { photo: '/landing/blouse.jpg', name: 'Blouse Ruffle Peach', price: 'Rp 175.000' },
]

const FEATURES = [
  { icon: '✿', title: 'Stok titipan', text: 'Foto, harga, dan butik asalnya. Cari barang mana pun dalam satu ketikan.' },
  { icon: '♡', title: 'Laku sekali ketuk', text: 'Harga sudah terisi. Tekan catat laku, selesai — bahkan dari HP di kasir.' },
  { icon: '✦', title: 'Hak butik otomatis', text: 'Harga modal atau bagi hasil, terhitung sendiri setiap barang laku.' },
  { icon: '❀', title: 'Uang yang jelas', text: 'Kas, laba, pengeluaran, dan sisa hutang ke butik dalam satu halaman.' },
]

const STEPS = [
  ['Titip masuk', 'Foto barang dari butik dan pasang harga jual.'],
  ['Barang laku', 'Ketuk barangnya, catat laku. Hak butik langsung tercatat.'],
  ['Bayar butik', 'Lihat sisa hutang tiap butik, bayar, dan semuanya rapi.'],
]

const MARQUEE = ['Koleksi baru tiap minggu', 'Stok terbatas, cepat habis', 'Tanya stok lewat WhatsApp', 'Gaya simpel, harga bersahabat', 'Cek katalog hari ini']

function photoPanel(src, alt, tag, className = '') {
  return `<figure class="landing-photo ${className}">
    <img src="${src}" alt="${alt}" loading="eager" />
    ${tag ? `<figcaption class="landing-tag">${tag}</figcaption>` : ''}
  </figure>`
}

function sampleCard(item) {
  return `<article class="product">
    <div class="landing-photo">
      <img src="${item.photo}" alt="${item.name}" loading="lazy" />
      <span class="product-badge">Siap jual</span>
    </div>
    <h3 class="mt-3 font-serif text-[1.4rem] leading-none">${item.name}</h3>
    <p class="mt-1.5 text-sm font-medium">${item.price}</p>
  </article>`
}

function moreTile() {
  return `<a href="/katalog" data-go class="product group">
    <div class="landing-photo">
      <img src="/landing/rack.jpg" alt="Rak pakaian berwarna netral" loading="lazy" />
      <div class="absolute inset-0 grid place-items-center bg-[#161212]/25 transition group-hover:bg-[#161212]/35">
        <span class="whitespace-nowrap bg-white px-3 py-2 text-[0.6rem] font-semibold uppercase tracking-[0.16em] sm:px-4 sm:py-2.5 sm:text-[0.7rem]">Lihat semua →</span>
      </div>
    </div>
    <h3 class="mt-3 font-serif text-[1.4rem] leading-none">Katalog lengkap</h3>
    <p class="mt-1.5 text-sm text-muted">Cari dan tanya stok</p>
  </a>`
}

export function mountLogin(root, go) {
  const marquee = MARQUEE.map((text) => `<span>${text}</span><i aria-hidden="true">✦</i>`).join('')
  root.innerHTML = `
    <div class="landing">
      <p class="landing-bar px-5 py-2.5 text-center">Untuk reseller butik titipan <span class="text-rose">✦</span> catat langsung dari HP</p>

      <header class="border-b border-[#ecebe8]">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-10">
          ${brandMark()}
          <nav class="landing-nav hidden items-center gap-8 md:flex">
            <a href="/katalog" data-go>Katalog</a>
            <a href="#rak">Baru masuk</a>
            <a href="#fitur">Fitur</a>
            <a href="#cara">Cara kerja</a>
          </nav>
          <div class="flex items-center gap-2">
            <a href="/katalog" data-go class="btn-line md:hidden">Katalog</a>
            <a href="#masuk" class="btn-line">Masuk</a>
          </div>
        </div>
      </header>

      <section class="mx-auto grid max-w-7xl gap-5 px-5 pt-6 pb-14 lg:grid-cols-[1fr_1.1fr_1fr] lg:gap-6 lg:px-10 lg:pt-8 lg:pb-20">
        ${photoPanel('/landing/hero-left.jpg', 'Perempuan memakai setelan krem', `<span class="landing-kicker">Koleksi titipan</span><span class="mt-0.5 block font-serif text-xl leading-none">Setelan Krem</span>`, 'hidden lg:block lg:min-h-[40rem]')}

        <div id="masuk" class="flex scroll-mt-6 flex-col justify-center lg:px-2">
          <p class="landing-kicker">Musim ini <b>✦</b> rak lebih rapi</p>
          <h1 class="landing-title mt-4 text-[3.4rem] sm:text-7xl lg:text-[5.2rem]">Rak rapi,<br><em>hati</em> tenang.</h1>
          <p class="mt-4 max-w-md text-[1rem] leading-relaxed text-muted">Catat barang titipan, penjualan, dan pembayaran ke butik. Tanpa buku, tanpa hitung manual.</p>

          <form class="login-card mt-7" data-login>
            <div class="flex items-center justify-between gap-3">
              <h2 class="landing-title text-4xl">Masuk</h2>
              ${bow('login-bow')}
            </div>
            <p class="mt-1.5 text-sm text-muted">Pakai akun yang diberikan pemilik toko.</p>
            <label class="mt-5 block text-sm font-medium">Nama pengguna
              <input class="field mt-1.5" name="username" autocomplete="username" autocapitalize="none" required />
            </label>
            <label class="mt-3.5 block text-sm font-medium">Kata sandi
              <input class="field mt-1.5" name="password" type="password" autocomplete="current-password" required />
            </label>
            <p data-error class="alert mt-4 hidden"></p>
            <button class="btn mt-5 w-full" type="submit">Masuk <span aria-hidden="true">→</span></button>
            <p class="mt-3.5 text-center text-xs text-muted">Lupa kata sandi? Minta pemilik toko untuk reset.</p>
          </form>
        </div>

        ${photoPanel('/landing/hero-right.jpg', 'Perempuan memakai mantel cokelat di trotoar', `<span class="landing-kicker">Baru laku</span><span class="mt-0.5 block font-serif text-xl leading-none">Mantel Camel</span>`, 'hidden lg:block lg:min-h-[40rem]')}

        <div class="grid grid-cols-2 gap-3 lg:hidden">
          ${photoPanel('/landing/hero-left.jpg', 'Perempuan memakai setelan krem', '', 'aspect-[3/4]')}
          ${photoPanel('/landing/hero-right.jpg', 'Perempuan memakai mantel cokelat', '', 'aspect-[3/4]')}
        </div>
      </section>

      <div class="landing-marquee" aria-hidden="true">
        <div class="landing-marquee-track">${marquee}${marquee}</div>
      </div>

      <section id="rak" class="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 lg:px-10 lg:py-20">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="landing-kicker">Baru masuk rak</p>
            <h2 class="landing-title mt-3 text-5xl lg:text-6xl">Ada di rak <em>hari ini.</em></h2>
          </div>
          <div class="max-w-xs">
            <p class="text-sm text-muted">Stok asli dari rak kami. Yang sudah laku otomatis hilang dari sini.</p>
            <a href="/katalog" data-go class="link mt-2 inline-block text-sm">Lihat semua stok →</a>
          </div>
        </div>
        <div data-new-in class="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
          ${SAMPLES.map(sampleCard).join('')}
          ${moreTile()}
        </div>
      </section>

      <section id="fitur" class="landing-grey scroll-mt-6">
        <div class="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20">
          <p class="landing-kicker">Fitur</p>
          <h2 class="landing-title mt-3 max-w-xl text-5xl lg:text-6xl">Semua yang butuh dicatat, <em>tanpa ribet.</em></h2>
          <div class="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            ${FEATURES.map((feature) => `
              <article class="feature">
                <span class="feature-icon" aria-hidden="true">${feature.icon}</span>
                <h3 class="mt-2 font-serif text-[1.7rem] leading-none">${feature.title}</h3>
                <p class="mt-2 text-sm leading-relaxed text-muted">${feature.text}</p>
              </article>`).join('')}
          </div>
        </div>
      </section>

      <section id="cara" class="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 lg:px-10 lg:py-20">
        <div class="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          ${photoPanel('/landing/store.jpg', 'Butik dengan rak gaun warna netral', '', 'hidden aspect-[4/5] lg:block')}
          <div>
            <p class="landing-kicker">Cara kerja</p>
            <h2 class="landing-title mt-3 text-5xl lg:text-6xl">Tiga langkah, <em>beres.</em></h2>
            <div class="mt-8 grid gap-7">
              ${STEPS.map(([title, text], index) => `
                <div class="flex gap-5 border-t border-[#ecebe8] pt-5">
                  <p class="step-number w-14 shrink-0">0${index + 1}</p>
                  <div>
                    <h3 class="text-lg font-semibold">${title}</h3>
                    <p class="mt-1 text-sm leading-relaxed text-muted">${text}</p>
                  </div>
                </div>`).join('')}
            </div>
            <a href="#masuk" class="btn mt-9">Mulai catat <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>

      <div data-follow></div>

      <footer class="bg-[#161212] text-white/70">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm lg:px-10">
          <span class="text-white">${brandMark()}</span>
          <div data-social-footer><p>Dicatat dengan rapi, dibayar dengan tenang.</p></div>
          <a href="/katalog" data-go class="text-white/60 hover:text-white">Lihat katalog →</a>
        </div>
      </footer>
    </div>
  `
  root.addEventListener('click', onClick)
  showRealStock()

  function onClick(event) {
    const link = event.target.closest('[data-go]')
    if (!link) return
    event.preventDefault()
    go(link.getAttribute('href'))
  }

  /* Swap the sample cards for what is really on the rack, plus the shop's social links. */
  async function showRealStock() {
    const [shop, page] = await Promise.all([
      loadShop(),
      api('/api/public/items?size=7').catch(() => null),
    ])
    const grid = root.querySelector('[data-new-in]')
    if (!grid) return
    if (page?.items?.length) grid.innerHTML = page.items.map((item) => productCard(item, shop)).join('') + moreTile()
    root.querySelector('[data-follow]').innerHTML = followBand(shop)
    const footer = socialLinks(shop, { className: 'on-dark' })
    if (footer) root.querySelector('[data-social-footer]').innerHTML = footer
  }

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
  return () => root.removeEventListener('click', onClick)
}
