// Cookie consent for Google Analytics (via Google Tag Manager), with Google Consent Mode v2.
// The default (denied) is set inline in index.html before GTM loads; this module shows the banner
// until the visitor chooses, stores the choice and tells GTM. "Cookie settings" reopens the banner.

const KEY = 'uxtospec-consent'
const banner = document.getElementById('consent')
const reopen = document.getElementById('cookies-open')

const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const store = (v) => { try { localStorage.setItem(KEY, v) } catch {} }

function choose(value) {
  store(value)
  window.gtag?.('consent', 'update', { analytics_storage: value })
  if (value === 'denied') {
    // Remove the Analytics cookies set before, if any.
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim()
      if (name === '_ga' || name.startsWith('_ga_')) {
        for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname.replace(/^www\./, '')}`]) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`
        }
      }
    }
  }
  banner.hidden = true
  reopen.hidden = false
  reopen.focus({ preventScroll: true })
}

for (const b of banner.querySelectorAll('[data-consent]')) b.addEventListener('click', () => choose(b.dataset.consent))
reopen.addEventListener('click', () => {
  reopen.hidden = true
  banner.hidden = false
  banner.querySelector('.primary').focus({ preventScroll: true })
})
// No choice yet: the banner. A choice made: only the link to change it.
if (['granted', 'denied'].includes(stored())) reopen.hidden = false
else banner.hidden = false
