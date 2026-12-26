// Closes the Tools launcher when someone clicks outside it or presses Escape.
(function () {
  function closeAll(except) {
    document.querySelectorAll('details.tools-launcher[open]').forEach(function (d) {
      if (d !== except) d.removeAttribute('open')
    })
  }
  document.addEventListener('click', function (e) {
    var inside = e.target instanceof Element ? e.target.closest('details.tools-launcher') : null
    closeAll(inside)
  })
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return
    var open = document.querySelector('details.tools-launcher[open]')
    if (!open) return
    open.removeAttribute('open')
    var s = open.querySelector('summary')
    if (s) s.focus()
  })
})()
