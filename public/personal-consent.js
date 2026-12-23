/*
 * Bhanu Beyond cookie consent for Google AdSense.
 *
 * Does nothing until the page has a google-adsense-account meta tag, which the
 * build adds once content/site.json has an AdSense publisher ID. Then it asks
 * each visitor once. The AdSense script loads only after they press Accept;
 * if they decline, no ad script loads at all. The choice is kept in this
 * browser (localStorage) and can be changed with any [data-consent-settings]
 * button, such as "Cookie settings" in the footer.
 *
 * Add ?consent-preview to any URL to see the banner before ads are switched on.
 * Visitors in the EEA, UK and Switzerland also need Google's own consent
 * message (AdSense > Privacy & messaging) before personalised ads can show.
 */
(function () {
  var KEY = 'bb-consent-v1'
  var meta = document.querySelector('meta[name="google-adsense-account"]')
  var client = meta && meta.getAttribute('content')
  var preview = /[?&]consent-preview\b/.test(window.location.search)
  if (!client && !preview) return

  document.documentElement.classList.add('bb-consent-active')

  var style = document.createElement('style')
  style.textContent = [
    '.bb-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:1000;max-width:560px;margin-left:auto;padding:20px 22px;',
    'background:#111115;color:#f5f5f0;border:1px solid #24242c;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.5);',
    'font:15px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.bb-consent p{margin:0;color:#a1a1aa}.bb-consent strong{display:block;margin-bottom:6px;color:#f5f5f0;font-size:16px}',
    '.bb-consent a{color:#f5f5f0;text-decoration:underline;text-decoration-color:#c8ff3d;text-underline-offset:3px}',
    '.bb-consent-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}',
    '.bb-consent button{font:inherit;font-weight:800;font-size:14px;border-radius:999px;padding:10px 18px;cursor:pointer;border:1px solid #24242c;background:transparent;color:#f5f5f0}',
    '.bb-consent button.bb-accept{background:#c8ff3d;border-color:#c8ff3d;color:#000}',
    '.bb-consent button:focus-visible{outline:3px solid #c8ff3d;outline-offset:3px}'
  ].join('')
  document.head.appendChild(style)

  function read() {
    try { return window.localStorage.getItem(KEY) } catch (error) { return null }
  }
  function save(value) {
    try { window.localStorage.setItem(KEY, value) } catch (error) { /* private mode: ask again next visit */ }
  }

  var loaded = false
  function loadAds() {
    if (loaded || !client) return
    loaded = true
    var script = document.createElement('script')
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client)
    document.head.appendChild(script)
  }

  var banner = null
  function close() {
    if (banner) { banner.remove(); banner = null }
  }
  function choose(value) {
    save(value)
    close()
    if (value === 'accepted') loadAds()
    else if (loaded) window.location.reload() // stop ads that were already loading
  }
  function open() {
    if (banner) return
    banner = document.createElement('div')
    banner.className = 'bb-consent'
    banner.setAttribute('role', 'dialog')
    banner.setAttribute('aria-live', 'polite')
    banner.setAttribute('aria-label', 'Cookie choices')
    banner.innerHTML = '<strong>Cookies for ads</strong>' +
      '<p>This site shows ads from Google, which use cookies to choose and measure them. Ads load only if you accept. ' +
      'Read the <a href="/privacy">privacy policy</a>.</p>' +
      '<div class="bb-consent-actions"><button type="button" class="bb-accept">Accept</button>' +
      '<button type="button" class="bb-decline">Decline</button></div>'
    banner.querySelector('.bb-accept').addEventListener('click', function () { choose('accepted') })
    banner.querySelector('.bb-decline').addEventListener('click', function () { choose('declined') })
    document.body.appendChild(banner)
  }

  document.addEventListener('click', function (event) {
    var target = event.target
    if (target && target.closest && target.closest('[data-consent-settings]')) {
      event.preventDefault()
      open()
    }
  })
  window.bbConsent = { open: open }

  var choice = read()
  if (choice === 'accepted') loadAds()
  if (!choice || preview) {
    if (document.body) open()
    else document.addEventListener('DOMContentLoaded', open)
  }
})()
