/* Bhanu Beyond Learning: slide viewer, code tabs and saved progress.
   Without JavaScript every slide shows as one long page, so nothing is hidden. */
(function () {
  'use strict'
  var KEY = 'bbl-progress-v1'
  function readProgress() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch (e) { return {} } }
  function writeProgress(p) { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch (e) { /* private mode */ } }

  /* ---------- code tabs (Python / C++) ---------- */
  document.querySelectorAll('.code[data-tabs]').forEach(function (box) {
    var tabs = box.querySelectorAll('.code-tabs button'), panes = box.querySelectorAll('pre')
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1 })
        panes.forEach(function (p, j) { p.hidden = i !== j })
        try { localStorage.setItem('bbl-lang', tab.textContent) } catch (e) { /* ignore */ }
      })
      tab.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return
        var n = (i + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
        tabs[n].focus(); tabs[n].click()
      })
    })
    var pref = null
    try { pref = localStorage.getItem('bbl-lang') } catch (e) { /* ignore */ }
    tabs.forEach(function (t) { if (pref && t.textContent === pref) t.click() })
  })

  /* ---------- slides ---------- */
  var deck = document.querySelector('.deck')
  if (deck) {
    var slides = [].slice.call(deck.querySelectorAll('.slide'))
    var bar = document.querySelector('.deck-bar')
    var prev = bar.querySelector('[data-prev]'), next = bar.querySelector('[data-next]')
    var count = bar.querySelector('.deck-count'), fill = bar.querySelector('.deck-progress span')
    var present = document.querySelector('[data-present]')
    var switchBtns = document.querySelectorAll('.view-switch button')
    var cur = 0
    function setMode(mode) {
      var slidesMode = mode === 'slides'
      deck.classList.toggle('is-slides', slidesMode)
      switchBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode)) })
      try { localStorage.setItem('bbl-view', mode) } catch (e) { /* ignore */ }
      if (slidesMode) show(cur, true)
    }
    function show(i, quiet) {
      cur = Math.max(0, Math.min(slides.length - 1, i))
      slides.forEach(function (s, j) { s.classList.toggle('is-current', j === cur) })
      count.textContent = (cur + 1) + ' / ' + slides.length
      fill.style.width = ((cur + 1) / slides.length * 100) + '%'
      prev.disabled = cur === 0
      next.textContent = cur === slides.length - 1 ? 'Finish' : 'Next'
      if (!quiet) {
        history.replaceState(null, '', '#slide-' + (cur + 1))
        var top = deck.getBoundingClientRect().top + window.scrollY - 90
        if (window.scrollY > top) window.scrollTo({ top: top })
      }
      if (cur === slides.length - 1) markSeen()
    }
    prev.addEventListener('click', function () { show(cur - 1) })
    next.addEventListener('click', function () {
      if (cur === slides.length - 1) { var end = document.querySelector('.lesson-end'); if (end) end.scrollIntoView({ block: 'center' }); return }
      show(cur + 1)
    })
    switchBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')) }) })
    document.addEventListener('keydown', function (ev) {
      if (!deck.classList.contains('is-slides')) return
      var t = ev.target
      if (t && (t.closest('.viz') || /INPUT|SELECT|TEXTAREA/.test(t.tagName) || t.closest('.code-tabs'))) return
      if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { ev.preventDefault(); show(cur + 1) }
      else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { ev.preventDefault(); show(cur - 1) }
      else if (ev.key === 'Escape' && document.body.classList.contains('present-mode')) togglePresent(false)
    })
    function togglePresent(on) {
      document.body.classList.toggle('present-mode', on)
      if (present) present.setAttribute('aria-pressed', String(on))
      if (on) {
        setMode('slides')
        if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {})
      } else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {})
    }
    if (present) present.addEventListener('click', function () { togglePresent(!document.body.classList.contains('present-mode')) })
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) togglePresent(false) })
    var m = /#slide-(\d+)/.exec(location.hash)
    if (m) cur = +m[1] - 1
    var saved = null
    try { saved = localStorage.getItem('bbl-view') } catch (e) { /* ignore */ }
    setMode(saved === 'page' ? 'page' : 'slides')
    if (m) show(cur)
  }

  /* ---------- progress ---------- */
  var lessonId = document.body.getAttribute('data-lesson')
  function markSeen() {
    if (!lessonId) return
    var p = readProgress()
    if (!p[lessonId]) { p[lessonId] = 'seen'; writeProgress(p) }
  }
  var doneBtn = document.querySelector('.done-toggle')
  if (doneBtn && lessonId) {
    var sync = function () {
      var done = readProgress()[lessonId] === 'done'
      doneBtn.setAttribute('aria-pressed', String(done))
      doneBtn.textContent = done ? 'Completed' : 'Mark as complete'
    }
    doneBtn.addEventListener('click', function () {
      var p = readProgress()
      if (p[lessonId] === 'done') delete p[lessonId]; else p[lessonId] = 'done'
      writeProgress(p); sync()
    })
    sync()
  }
  var prog = readProgress()
  document.querySelectorAll('[data-lesson-row]').forEach(function (row) {
    if (prog[row.getAttribute('data-lesson-row')] === 'done') row.classList.add('is-done')
  })
  document.querySelectorAll('[data-course-progress]').forEach(function (el) {
    var ids = (el.getAttribute('data-course-progress') || '').split(' ').filter(Boolean)
    var done = ids.filter(function (id) { return prog[id] === 'done' }).length
    var bar = el.querySelector('span'), label = el.parentNode.querySelector('[data-progress-label]')
    if (bar) bar.style.width = (ids.length ? done / ids.length * 100 : 0) + '%'
    if (label && done) label.textContent = done + ' of ' + ids.length + ' done'
  })
})()
