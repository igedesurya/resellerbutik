import './style.css'
import { logout, restore, session } from './api'
import { regroupAmount } from './format'
import { mountBoutiques } from './pages/boutiques'
import { mountCatalog } from './pages/catalog'
import { mountHome } from './pages/home'
import { mountItems } from './pages/items'
import { mountLogin } from './pages/login'
import { mountMoney } from './pages/money'
import { mountPayments } from './pages/payments'
import { mountStaff } from './pages/staff'
import { renderShell, setActive } from './shell'

const pages = {
  '/': mountHome,
  '/barang': mountItems,
  '/uang': mountMoney,
  '/butik': mountBoutiques,
  '/staf': mountStaff,
  '/pembayaran': mountPayments,
}

let cleanup = () => {}
let shellReady = false

/* Pages anyone can open, signed in or not, outside the app shell. */
const publicPages = {
  '/katalog': mountCatalog,
}

function allowed(path, user) {
  if (publicPages[path]) return path
  if (!user) return '/login'
  if (path === '/login') return '/'
  if (user.role === 'BOUTIQUE' && ['/uang', '/butik', '/staf'].includes(path)) return '/'
  if (user.role === 'STAFF' && ['/butik', '/staf'].includes(path)) return '/'
  if (user.role !== 'BOUTIQUE' && path === '/pembayaran') return '/uang'
  return pages[path] ? path : '/'
}

function appRoot() {
  return document.querySelector('#app')
}

export function go(path) {
  history.pushState({}, '', path)
  show(path)
}

async function show(path) {
  await restore()
  path = allowed(path, session.user)
  if (path !== location.pathname) history.replaceState({}, '', path)
  cleanup()
  cleanup = () => {}
  const root = appRoot()
  if (path === '/login' || publicPages[path]) {
    shellReady = false
    root.innerHTML = ''
    window.scrollTo(0, 0)
    cleanup = (path === '/login' ? mountLogin : publicPages[path])(root, go) || (() => {})
    return
  }
  if (!shellReady) {
    renderShell(root, session.user)
    shellReady = true
    root.querySelectorAll('[data-logout]').forEach((button) => {
      button.addEventListener('click', async () => {
        await logout()
        go('/login')
      })
    })
  }
  setActive(path)
  // A fresh element per visit: listeners a page attaches die with it, instead of piling up on #page
  // and firing on other pages' forms.
  const view = document.createElement('div')
  root.querySelector('#page').replaceChildren(view)
  cleanup = (await pages[path](view)) || (() => {})
}

// Bound once: the shell is re-rendered after each sign-in, and a listener per render would navigate twice.
appRoot().addEventListener('click', (event) => {
  const link = event.target.closest('[data-nav]')
  if (!link) return
  event.preventDefault()
  go(link.getAttribute('href'))
})
window.addEventListener('popstate', () => show(location.pathname))
window.addEventListener('session-expired', () => {
  if (location.pathname !== '/login' && !publicPages[location.pathname]) go('/login')
})
document.addEventListener('input', (event) => {
  if (event.target.matches?.('[data-money]')) regroupAmount(event.target)
})
show(location.pathname || '/')
