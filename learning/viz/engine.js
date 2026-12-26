/* Bhanu Beyond Learning: step-by-step animated SVG player.
 *
 * A "scene" is a list of frames. Each frame has a caption, an optional code line
 * to highlight, and panels to draw (array, list, vars, grid, graph, bars,
 * intervals). The player draws a frame as SVG and moves between frames with
 * CSS transitions, so pointers slide and cells change colour instead of jumping.
 *
 * Scenes come from two places:
 *  - registered recorders (scenes-*.js), which run a real algorithm and record frames
 *  - JSON written inside a lesson's Markdown (```flow and ```bars blocks)
 *
 * Plain browser script, no build step. Also loads in Node (for tests) through
 * the module.exports at the bottom.
 */
(function (root) {
  'use strict'
  var NS = 'http://www.w3.org/2000/svg'
  var W = 720
  var registry = {}

  /* ---------- small helpers ---------- */
  function txtWidth(s, size) { return String(s).length * (size || 14) * 0.58 }
  function stateOf(states, key) { return (states && states[key]) || '' }
  function el(k, t, a, s, x, layer) { return { k: k, t: t, a: a || {}, s: s || {}, x: x, L: layer || 1 } }
  function tr(x, y) { return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' }
  function wrapWords(text, max) {
    var words = String(text).split(/\s+/), lines = [], cur = ''
    words.forEach(function (w) {
      if (!cur) cur = w
      else if ((cur + ' ' + w).length <= max) cur += ' ' + w
      else { lines.push(cur); cur = w }
    })
    if (cur) lines.push(cur)
    return lines
  }

  /* ---------- panel layouts: each returns { h, els } ---------- */
  var layouts = {}

  layouts.array = function (p, y0, id) {
    var vals = p.values || [], n = vals.length, els = [], y = y0
    if (p.label) { els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label)); y += 24 }
    var gap = 6, cw = Math.min(p.cellW || 52, Math.floor((W - (n - 1) * gap) / Math.max(n, 1))), ch = 46
    var total = n * cw + (n - 1) * gap, x0 = Math.max(0, (W - total) / 2)
    function cx(i) { return x0 + i * (cw + gap) }
    ;(p.ranges || []).forEach(function (r, ri) {
      var key = id + 'rng' + (r.key || ri)
      els.push(el(key, 'rect', { class: 'v-range v-range-' + (r.cls || 'window'), rx: 12, height: ch + 12, width: Math.max(0, cx(r.r) - cx(r.l) + cw + 12) }, { transform: tr(cx(r.l) - 6, y - 6) }, null, 0))
      if (r.label) els.push(el(key + 't', 'text', { class: 'v-range-label', 'text-anchor': 'start' }, { transform: tr(cx(r.l) - 4, y - 10) }, r.label, 3))
    })
    for (var i = 0; i < n; i++) {
      var st = stateOf(p.states, i)
      els.push(el(id + 'c' + i, 'rect', { class: 'v-cell' + (st ? ' is-' + st : ''), width: cw, height: ch, rx: 8 }, { transform: tr(cx(i), y) }))
      var label = vals[i] === null || vals[i] === undefined ? '' : String(vals[i])
      els.push(el(id + 'v' + i, 'text', { class: 'v-cell-text' + (st ? ' is-' + st : '') + (label.length > 3 ? ' is-small' : ''), 'text-anchor': 'middle' }, { transform: tr(cx(i) + cw / 2, y + ch / 2 + 5) }, label, 2))
      if (p.indices !== false) els.push(el(id + 'i' + i, 'text', { class: 'v-index', 'text-anchor': 'middle' }, { transform: tr(cx(i) + cw / 2, y + ch + 16) }, p.indexLabels ? p.indexLabels[i] : String(i), 2))
    }
    y += ch + (p.indices !== false ? 22 : 8)
    // pointers, stacked when several share an index
    var byIdx = {}, rows = 0
    Object.keys(p.pointers || {}).forEach(function (name) {
      var idx = p.pointers[name]
      if (idx === null || idx === undefined || idx < -1 || idx > n) return
      byIdx[idx] = byIdx[idx] || []
      byIdx[idx].push(name)
      rows = Math.max(rows, byIdx[idx].length)
    })
    Object.keys(byIdx).forEach(function (idx) {
      byIdx[idx].forEach(function (name, r) {
        var x = cx(+idx) + cw / 2, yy = y + r * 22
        els.push(el(id + 'pa' + name, 'path', { class: 'v-ptr', d: 'M0,0 L-6,9 L6,9 Z' }, { transform: tr(x, yy + 2) }, null, 3))
        els.push(el(id + 'pt' + name, 'text', { class: 'v-ptr-text', 'text-anchor': 'middle' }, { transform: tr(x, yy + 24) }, name, 3))
      })
    })
    y += rows ? rows * 22 + 10 : 0
    return { h: y - y0, els: els }
  }

  layouts.list = function (p, y0, id) {
    var items = p.items || [], els = [], y = y0
    els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label || ''))
    y += 24
    var x = 0, h = 40
    if (!items.length) els.push(el(id + 'empty', 'text', { class: 'v-muted', x: 0, y: y + 25 }, {}, p.empty || 'empty'))
    items.forEach(function (it, i) {
      var label = String(it), w = Math.max(44, txtWidth(label, 15) + 22), st = stateOf(p.states, i)
      if (x + w > W) { x = 0; y += h + 8 }
      var key = id + 'it' + (p.keys ? p.keys[i] : i)
      els.push(el(key, 'rect', { class: 'v-cell' + (st ? ' is-' + st : ''), width: w, height: h, rx: 8 }, { transform: tr(x, y) }))
      els.push(el(key + 't', 'text', { class: 'v-cell-text' + (st ? ' is-' + st : ''), 'text-anchor': 'middle' }, { transform: tr(x + w / 2, y + h / 2 + 5) }, label, 2))
      x += w + 6
    })
    if (p.note) { els.push(el(id + 'note', 'text', { class: 'v-muted', 'text-anchor': 'end', x: W, y: y0 + 14 }, {}, p.note)) }
    return { h: y + h - y0, els: els }
  }

  layouts.vars = function (p, y0, id) {
    var els = [], x = 0, y = y0, h = 32
    ;(p.items || []).forEach(function (kv, i) {
      var label = kv[0] + ' = ' + kv[1], w = txtWidth(label, 14) + 24
      if (x + w > W) { x = 0; y += h + 8 }
      els.push(el(id + 'v' + i, 'rect', { class: 'v-chip' + (kv[2] ? ' is-' + kv[2] : ''), width: w, height: h, rx: 16 }, { transform: tr(x, y) }))
      els.push(el(id + 'vt' + i, 'text', { class: 'v-chip-text', 'text-anchor': 'middle' }, { transform: tr(x + w / 2, y + 21) }, label, 2))
      x += w + 8
    })
    return { h: y + h - y0, els: els }
  }

  layouts.grid = function (p, y0, id) {
    var rows = p.rows || [], els = [], y = y0
    if (p.label) { els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label)); y += 24 }
    var nr = rows.length, nc = nr ? rows[0].length : 0
    var lw = p.rowLabels ? 34 : 0, th = p.colLabels ? 22 : 0
    var cs = Math.min(p.cellSize || 44, Math.floor((W - lw) / Math.max(nc, 1)) - 4)
    var x0 = lw + Math.max(0, (W - lw - nc * (cs + 4)) / 2)
    if (p.colLabels) p.colLabels.forEach(function (c, j) {
      els.push(el(id + 'cl' + j, 'text', { class: 'v-index', 'text-anchor': 'middle' }, { transform: tr(x0 + j * (cs + 4) + cs / 2, y + 14) }, c, 2))
    })
    y += th
    for (var r = 0; r < nr; r++) {
      if (p.rowLabels) els.push(el(id + 'rl' + r, 'text', { class: 'v-index', 'text-anchor': 'end' }, { transform: tr(x0 - 8, y + r * (cs + 4) + cs / 2 + 5) }, p.rowLabels[r], 2))
      for (var c = 0; c < nc; c++) {
        var st = stateOf(p.states, r + ',' + c), v = rows[r][c]
        var label = v === null || v === undefined ? '' : String(v)
        els.push(el(id + 'g' + r + '_' + c, 'rect', { class: 'v-cell' + (st ? ' is-' + st : ''), width: cs, height: cs, rx: 6 }, { transform: tr(x0 + c * (cs + 4), y + r * (cs + 4)) }))
        els.push(el(id + 'gt' + r + '_' + c, 'text', { class: 'v-cell-text' + (st ? ' is-' + st : '') + (cs < 36 || label.length > 2 ? ' is-small' : ''), 'text-anchor': 'middle' }, { transform: tr(x0 + c * (cs + 4) + cs / 2, y + r * (cs + 4) + cs / 2 + 5) }, label, 2))
      }
    }
    return { h: th + nr * (cs + 4) + (p.label ? 24 : 0), els: els }
  }

  // Graphs and diagrams. Nodes have x, y in the panel's own units (0..p.w, 0..p.h).
  layouts.graph = function (p, y0, id) {
    var els = [], y = y0
    if (p.label) { els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label)); y += 24 }
    var pw = p.w || W, ph = p.h || 300, sc = Math.min(1, W / pw), ox = (W - pw * sc) / 2
    var pos = {}
    ;(p.nodes || []).forEach(function (n) { pos[n.id] = { x: ox + n.x * sc, y: y + n.y * sc, n: n } })
    function box(n) {
      if (n.shape === 'box') return { w: (n.w || 150) * sc, h: (n.h || 56) * sc }
      return null
    }
    function clip(a, b) {
      // move point from centre of a toward b until it leaves a's shape
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1
      var bx = box(a.n)
      if (!bx) { var r = (a.n.r || 20) * sc + 2; return { x: a.x + dx / len * r, y: a.y + dy / len * r } }
      var tx = dx ? (bx.w / 2 + 3) / Math.abs(dx) : Infinity, ty = dy ? (bx.h / 2 + 3) / Math.abs(dy) : Infinity
      var t = Math.min(tx, ty)
      return { x: a.x + dx * t, y: a.y + dy * t }
    }
    ;(p.edges || []).forEach(function (e) {
      var A = pos[e.a], B = pos[e.b]
      if (!A || !B) return
      var key = e.key || (e.a + '-' + e.b), st = stateOf(p.edgeStates, key)
      var s = clip(A, B), t = clip(B, A)
      els.push(el(id + 'e' + key, 'line', { class: 'v-edge' + (st ? ' is-' + st : ''), x1: s.x, y1: s.y, x2: t.x, y2: t.y }, {}, null, 0))
      if (e.dir) {
        var ang = Math.atan2(t.y - s.y, t.x - s.x) * 180 / Math.PI
        els.push(el(id + 'ea' + key, 'path', { class: 'v-arrow' + (st ? ' is-' + st : ''), d: 'M0,0 L-11,-5.5 L-11,5.5 Z' }, { transform: tr(t.x, t.y) + ' rotate(' + ang.toFixed(1) + 'deg)' }, null, 0))
      }
      if (e.label !== undefined && e.label !== '') {
        var mx = (s.x + t.x) / 2, my = (s.y + t.y) / 2, lab = String(e.label), lw = txtWidth(lab, 12) + 10
        els.push(el(id + 'ewb' + key, 'rect', { class: 'v-edge-label-bg', width: lw, height: 18, rx: 4 }, { transform: tr(mx - lw / 2, my - 10) }, null, 1))
        els.push(el(id + 'ew' + key, 'text', { class: 'v-edge-label', 'text-anchor': 'middle' }, { transform: tr(mx, my + 3) }, lab, 2))
      }
    })
    ;(p.nodes || []).forEach(function (n) {
      var P = pos[n.id], st = stateOf(p.nodeStates, n.id), bx = box(n)
      if (bx) {
        els.push(el(id + 'n' + n.id, 'rect', { class: 'v-node v-box' + (st ? ' is-' + st : ''), width: bx.w, height: bx.h, rx: 10 }, { transform: tr(P.x - bx.w / 2, P.y - bx.h / 2) }))
        var lines = wrapWords(n.label, Math.max(8, Math.floor((n.w || 150) / 8.2)))
        lines.forEach(function (ln, li) {
          els.push(el(id + 'nt' + n.id + '_' + li, 'text', { class: 'v-node-text is-box' + (st ? ' is-' + st : ''), 'text-anchor': 'middle' }, { transform: tr(P.x, P.y + 5 + (li - (lines.length - 1) / 2) * 17) }, ln, 2))
        })
      } else {
        var r = (n.r || 20) * sc
        els.push(el(id + 'n' + n.id, 'circle', { class: 'v-node' + (st ? ' is-' + st : ''), r: r, cx: 0, cy: 0 }, { transform: tr(P.x, P.y) }))
        els.push(el(id + 'nt' + n.id, 'text', { class: 'v-node-text' + (st ? ' is-' + st : '') + (String(n.label).length > 3 ? ' is-small' : ''), 'text-anchor': 'middle' }, { transform: tr(P.x, P.y + 5) }, n.label === undefined ? n.id : n.label, 2))
      }
      var sub = p.subs && p.subs[n.id] !== undefined ? p.subs[n.id] : n.sub
      if (sub !== undefined && sub !== null && sub !== '') {
        var off = bx ? bx.h / 2 + 16 : (n.r || 20) * sc + 16
        els.push(el(id + 'ns' + n.id, 'text', { class: 'v-node-sub', 'text-anchor': 'middle' }, { transform: tr(P.x, P.y + off) }, sub, 3))
      }
    })
    return { h: ph * sc + (p.label ? 24 : 0) + 8, els: els }
  }

  layouts.bars = function (p, y0, id) {
    var els = [], y = y0
    if (p.label) { els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label)); y += 24 }
    var lw = p.labelWidth || 150, bw = W - lw - 70
    ;(p.items || []).forEach(function (it, i) {
      var st = it.cls || '', key = id + 'b' + (it.key || it.label)
      els.push(el(key + 'l', 'text', { class: 'v-bar-label', 'text-anchor': 'end' }, { transform: tr(lw - 10, y + 19) }, it.label, 2))
      els.push(el(key + 'bg', 'rect', { class: 'v-bar-track', width: bw, height: 26, rx: 6 }, { transform: tr(lw, y) }, null, 0))
      els.push(el(key, 'rect', { class: 'v-bar' + (st ? ' is-' + st : ''), width: Math.max(2, bw * Math.max(0, Math.min(1, it.value))), height: 26, rx: 6 }, { transform: tr(lw, y) }))
      els.push(el(key + 'v', 'text', { class: 'v-bar-value' }, { transform: tr(lw + bw + 10, y + 19) }, it.text !== undefined ? it.text : Math.round(it.value * 100) + '%', 2))
      y += 34
    })
    return { h: y - y0, els: els }
  }

  layouts.intervals = function (p, y0, id) {
    var els = [], y = y0, min = p.min, max = p.max
    if (p.label) { els.push(el(id + 'lbl', 'text', { class: 'v-label', x: 0, y: y + 14 }, {}, p.label)); y += 24 }
    var x0 = 20, sw = (W - 40) / (max - min)
    function X(v) { return x0 + (v - min) * sw }
    for (var t = min; t <= max; t++) {
      els.push(el(id + 'tk' + t, 'line', { class: 'v-tick', x1: X(t), x2: X(t), y1: y, y2: y + 6 }, {}, null, 0))
      if ((t - min) % (p.tickEvery || 1) === 0) els.push(el(id + 'tl' + t, 'text', { class: 'v-index', 'text-anchor': 'middle', x: X(t), y: y + 20 }, {}, String(t), 2))
    }
    y += 30
    var rowsUsed = 0
    ;(p.items || []).forEach(function (it, i) {
      var row = it.row !== undefined ? it.row : i, st = it.cls || '', key = id + 'iv' + (it.key || i)
      rowsUsed = Math.max(rowsUsed, row + 1)
      els.push(el(key, 'rect', { class: 'v-cell' + (st ? ' is-' + st : ''), width: Math.max(4, (it.e - it.s) * sw), height: 28, rx: 6 }, { transform: tr(X(it.s), y + row * 36) }))
      els.push(el(key + 't', 'text', { class: 'v-cell-text is-small' + (st ? ' is-' + st : ''), 'text-anchor': 'middle' }, { transform: tr(X((it.s + it.e) / 2), y + row * 36 + 19) }, it.label || ('[' + it.s + ', ' + it.e + ']'), 2))
    })
    return { h: 30 + rowsUsed * 36 + (p.label ? 24 : 0), els: els }
  }

  /* ---------- the player ---------- */
  function Player(host, scene, opts) {
    this.host = host
    this.scene = scene
    this.opts = opts || {}
    this.i = 0
    this.speed = 1
    this.timer = null
    this.nodes = {}
    this.build()
    this.load(scene.input ? scene.input.value : undefined)
  }

  Player.prototype.build = function () {
    var self = this, h = this.host
    h.classList.add('viz')
    h.innerHTML = ''
    h.setAttribute('role', 'group')
    h.setAttribute('aria-roledescription', 'step-by-step animation')
    if (this.scene.title) h.setAttribute('aria-label', this.scene.title)
    var wrap = document.createElement('div')
    wrap.className = 'viz-main' + (this.scene.code ? ' has-code' : '')
    var stage = document.createElement('div')
    stage.className = 'viz-stage'
    var svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('viewBox', '0 0 ' + W + ' 200')
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-hidden', 'true')
    this.layers = [0, 1, 2, 3].map(function () { var g = document.createElementNS(NS, 'g'); svg.appendChild(g); return g })
    stage.appendChild(svg)
    this.svg = svg
    var caption = document.createElement('p')
    caption.className = 'viz-caption'
    caption.setAttribute('aria-live', 'polite')
    this.caption = caption
    var left = document.createElement('div')
    left.className = 'viz-left'
    left.appendChild(stage)
    left.appendChild(caption)
    wrap.appendChild(left)
    if (this.scene.code) {
      var pre = document.createElement('pre')
      pre.className = 'viz-code'
      pre.setAttribute('aria-label', 'Code, with the running line highlighted')
      this.codeLines = this.scene.code.map(function (line, n) {
        var span = document.createElement('span')
        span.className = 'viz-line'
        span.textContent = line || ' '
        span.setAttribute('data-n', n + 1)
        pre.appendChild(span)
        return span
      })
      wrap.appendChild(pre)
    }
    h.appendChild(wrap)

    var bar = document.createElement('div')
    bar.className = 'viz-controls'
    function btn(label, title, fn, cls) {
      var b = document.createElement('button')
      b.type = 'button'
      b.className = 'viz-btn ' + (cls || '')
      b.textContent = label
      b.setAttribute('aria-label', title)
      b.title = title
      b.addEventListener('click', fn)
      bar.appendChild(b)
      return b
    }
    this.bRestart = btn('Restart', 'Back to the first step (Home)', function () { self.stop(); self.go(0) })
    this.bBack = btn('Back', 'Previous step (Left arrow)', function () { self.stop(); self.go(self.i - 1) })
    this.bPlay = btn('Play', 'Play or pause (Space)', function () { self.toggle() }, 'is-primary')
    this.bNext = btn('Next', 'Next step (Right arrow)', function () { self.stop(); self.go(self.i + 1) })
    var range = document.createElement('input')
    range.type = 'range'
    range.min = 0
    range.className = 'viz-range'
    range.setAttribute('aria-label', 'Jump to step')
    range.addEventListener('input', function () { self.stop(); self.go(+range.value) })
    bar.appendChild(range)
    this.range = range
    var count = document.createElement('span')
    count.className = 'viz-count'
    bar.appendChild(count)
    this.count = count
    var sel = document.createElement('select')
    sel.className = 'viz-speed'
    sel.setAttribute('aria-label', 'Speed')
    ;[['0.5', '0.5x'], ['1', '1x'], ['2', '2x']].forEach(function (o) {
      var op = document.createElement('option')
      op.value = o[0]; op.textContent = o[1]
      if (o[0] === '1') op.selected = true
      sel.appendChild(op)
    })
    sel.addEventListener('change', function () { self.speed = +sel.value; if (self.timer) { self.stop(); self.play() } })
    bar.appendChild(sel)
    h.appendChild(bar)

    if (this.scene.input) {
      var form = document.createElement('form')
      form.className = 'viz-input'
      var lab = document.createElement('label')
      var id = 'vi' + Math.random().toString(36).slice(2, 8)
      lab.setAttribute('for', id)
      lab.textContent = this.scene.input.label || 'Try your own input'
      var inp = document.createElement('input')
      inp.id = id
      inp.value = this.scene.input.value
      inp.spellcheck = false
      inp.autocomplete = 'off'
      var go = document.createElement('button')
      go.type = 'submit'
      go.className = 'viz-btn'
      go.textContent = 'Run'
      var err = document.createElement('span')
      err.className = 'viz-error'
      err.setAttribute('role', 'status')
      form.appendChild(lab); form.appendChild(inp); form.appendChild(go); form.appendChild(err)
      form.addEventListener('submit', function (ev) {
        ev.preventDefault()
        try { self.stop(); self.load(inp.value); err.textContent = '' } catch (e) { err.textContent = e.message || String(e) }
      })
      if (this.scene.input.hint) {
        var hint = document.createElement('p')
        hint.className = 'viz-hint'
        hint.textContent = this.scene.input.hint
        form.appendChild(hint)
      }
      h.appendChild(form)
    }

    h.tabIndex = 0
    h.addEventListener('keydown', function (ev) {
      if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) && ev.target.type !== 'range') return
      var k = ev.key
      if (k === ' ' || k === 'Spacebar') { if (ev.target.tagName === 'BUTTON') return; ev.preventDefault(); self.toggle() }
      else if (k === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); self.stop(); self.go(self.i + 1) }
      else if (k === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); self.stop(); self.go(self.i - 1) }
      else if (k === 'Home') { ev.preventDefault(); self.stop(); self.go(0) }
      else if (k === 'End') { ev.preventDefault(); self.stop(); self.go(self.frames.length - 1) }
    })
  }

  Player.prototype.load = function (input) {
    var frames = this.scene.frames || this.scene.run(input)
    if (!frames || !frames.length) throw new Error('Nothing to show for that input.')
    this.frames = frames
    this.range.max = frames.length - 1
    this.clear()
    this.go(0, true)
  }

  Player.prototype.clear = function () {
    var self = this
    Object.keys(this.nodes).forEach(function (k) { self.nodes[k].remove() })
    this.nodes = {}
  }

  Player.prototype.toggle = function () { if (this.timer) this.stop(); else this.play() }
  Player.prototype.play = function () {
    var self = this
    if (this.i >= this.frames.length - 1) this.go(0)
    this.bPlay.textContent = 'Pause'
    this.bPlay.setAttribute('aria-pressed', 'true')
    this.timer = setInterval(function () {
      if (self.i >= self.frames.length - 1) { self.stop(); return }
      self.go(self.i + 1)
    }, 1150 / this.speed)
  }
  Player.prototype.stop = function () {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.bPlay.textContent = this.i >= (this.frames ? this.frames.length - 1 : 0) ? 'Replay' : 'Play'
    this.bPlay.setAttribute('aria-pressed', 'false')
  }

  Player.prototype.go = function (i, instant) {
    if (!this.frames) return
    i = Math.max(0, Math.min(this.frames.length - 1, i))
    this.i = i
    var f = this.frames[i]
    this.draw(f, instant)
    this.caption.textContent = f.caption || ''
    this.range.value = i
    this.count.textContent = 'Step ' + (i + 1) + ' of ' + this.frames.length
    this.bBack.disabled = i === 0
    this.bNext.disabled = i === this.frames.length - 1
    if (!this.timer) this.bPlay.textContent = i === this.frames.length - 1 ? 'Replay' : 'Play'
    if (this.codeLines) {
      var lines = [].concat(f.line === undefined ? [] : f.line)
      this.codeLines.forEach(function (s, n) { s.classList.toggle('is-on', lines.indexOf(n) !== -1) })
    }
  }

  Player.prototype.draw = function (f, instant) {
    var self = this, all = [], y = 4
    ;(f.panels || []).forEach(function (p, pi) {
      var lay = layouts[p.type]
      if (!lay) return
      var out = lay(p, y, (p.id || ('p' + pi)) + ':')
      all = all.concat(out.els)
      y += out.h + 18
    })
    var height = Math.max(60, y - 10)
    this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + height)
    var seen = {}
    all.forEach(function (d) {
      seen[d.k] = true
      var node = self.nodes[d.k]
      var fresh = !node || node.tagName !== d.t
      if (fresh) {
        if (node) node.remove()
        node = document.createElementNS(NS, d.t)
        node.setAttribute('data-k', d.k)
        if (!instant) node.classList.add('v-enter')
        self.layers[d.L].appendChild(node)
        self.nodes[d.k] = node
      }
      Object.keys(d.a).forEach(function (name) {
        var v = String(d.a[name])
        if (name === 'class') v += (fresh && !instant ? ' v-enter' : '')
        if (node.getAttribute(name) !== v) node.setAttribute(name, v)
      })
      Object.keys(d.s).forEach(function (name) { if (node.style[name] !== d.s[name]) node.style[name] = d.s[name] })
      if (d.x !== null && d.x !== undefined && node.textContent !== String(d.x)) node.textContent = String(d.x)
      if (fresh && !instant) {
        node.getBoundingClientRect()
        requestAnimationFrame(function () { node.classList.remove('v-enter') })
      }
    })
    Object.keys(this.nodes).forEach(function (k) {
      if (!seen[k]) { self.nodes[k].remove(); delete self.nodes[k] }
    })
  }

  /* ---------- recorder helpers for scene files ---------- */
  function Rec() { this.frames = [] }
  Rec.prototype.add = function (caption, line, panels) {
    this.frames.push({ caption: caption, line: line, panels: JSON.parse(JSON.stringify(panels)) })
    return this
  }

  function register(name, def) { registry[name] = def }

  /* ---------- scenes written as JSON in lesson Markdown ---------- */
  // ```flow  {"w":720,"h":300,"nodes":[...],"edges":[["a","b","label"]],"steps":[{"text":"...","on":["a"],"edges":["a-b"],"warn":["b"]}]}
  function flowScene(spec) {
    var nodes = (spec.nodes || []).map(function (n) {
      return { id: n.id, label: n.label, x: n.x, y: n.y, w: n.w || 150, h: n.h || 56, shape: n.shape || 'box', r: n.r }
    })
    var edges = (spec.edges || []).map(function (e) {
      return Array.isArray(e) ? { a: e[0], b: e[1], label: e[2] || '', dir: e[3] !== false, key: e[0] + '-' + e[1] } : e
    })
    var steps = spec.steps && spec.steps.length ? spec.steps : [{ text: spec.caption || '' }]
    var frames = steps.map(function (s) {
      var ns = {}, es = {}
      ;(s.on || []).forEach(function (id) { ns[id] = 'active' })
      ;(s.done || []).forEach(function (id) { ns[id] = 'done' })
      ;(s.warn || []).forEach(function (id) { ns[id] = 'warn' })
      ;(s.dim || []).forEach(function (id) { ns[id] = 'dim' })
      ;(s.edges || []).forEach(function (k) { es[k] = 'active' })
      ;(s.warnEdges || []).forEach(function (k) { es[k] = 'warn' })
      return { caption: s.text, panels: [{ type: 'graph', w: spec.w || W, h: spec.h || 300, nodes: nodes, edges: edges, nodeStates: ns, edgeStates: es, subs: s.subs }] }
    })
    return { title: spec.title, frames: frames }
  }
  // ```bars  {"label":"...","steps":[{"text":"...","items":[{"label":"this","value":0.4,"cls":"active"}]}]}
  function barsScene(spec) {
    return {
      title: spec.title,
      frames: (spec.steps || []).map(function (s) {
        var panels = []
        if (s.tokens) panels.push({ type: 'list', label: spec.tokensLabel || 'Text so far', items: s.tokens, states: s.tokenStates || {} })
        panels.push({ type: 'bars', label: s.label || spec.label, items: s.items || [] })
        return { caption: s.text, panels: panels }
      })
    }
  }

  function mount(host) {
    var name = host.getAttribute('data-viz')
    var scene
    if (name === 'flow' || name === 'bars') {
      var raw = host.querySelector('script[type="application/json"]')
      var spec = JSON.parse(raw ? raw.textContent : '{}')
      scene = name === 'flow' ? flowScene(spec) : barsScene(spec)
    } else {
      scene = registry[name]
      if (!scene) { host.textContent = 'Animation "' + name + '" is not available yet.'; return }
    }
    return new Player(host, scene)
  }

  var api = { register: register, registry: registry, Rec: Rec, Player: Player, mount: mount, flowScene: flowScene, barsScene: barsScene, layouts: layouts }
  root.LearnViz = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  if (typeof document !== 'undefined') {
    var start = function () {
      var hosts = document.querySelectorAll('[data-viz]')
      for (var i = 0; i < hosts.length; i++) {
        try { mount(hosts[i]) } catch (e) { hosts[i].textContent = 'This animation could not load.'; if (root.console) console.error(e) }
      }
    }
    // Scene files register after this file runs, so wait for the whole page.
    if (document.readyState === 'complete') setTimeout(start, 0)
    else document.addEventListener('DOMContentLoaded', start)
  }
})(typeof window !== 'undefined' ? window : globalThis)
