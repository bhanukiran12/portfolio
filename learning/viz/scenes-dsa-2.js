/* DSA animations, part 2: linked lists, trees, heaps, recursion, graphs,
 * dynamic programming, bits, range queries and string matching.
 * Captions and code are original to Bhanu Beyond Learning.
 */
(function (V) {
  'use strict'
  var Rec = V.Rec

  function nums(str, max) {
    var parts = String(str).split(/[\s,]+/).filter(Boolean)
    if (!parts.length) throw new Error('Type a few numbers separated by commas.')
    if (parts.length > max) throw new Error('Use at most ' + max + ' numbers.')
    return parts.map(function (p) {
      var n = Number(p)
      if (!isFinite(n) || Math.floor(n) !== n || Math.abs(n) > 999) throw new Error('"' + p + '" is not a whole number between -999 and 999.')
      return n
    })
  }
  // Binary tree stored by heap index: children of i are 2i+1 and 2i+2; null = no node.
  function treeNodes(vals, w, gapY) {
    var nodes = [], edges = []
    vals.forEach(function (v, i) {
      if (v === null) return
      var d = Math.floor(Math.log2(i + 1)), pos = i + 1 - Math.pow(2, d)
      nodes.push({ id: 't' + i, label: v, x: (pos + 0.5) * w / Math.pow(2, d), y: 30 + d * (gapY || 72), r: 19 })
      if (i > 0) edges.push({ a: 't' + Math.floor((i - 1) / 2), b: 't' + i, key: 't' + i })
    })
    return { nodes: nodes, edges: edges }
  }
  function ordinal(k) { var s = ['th', 'st', 'nd', 'rd'], v = k % 100; return k + (s[(v - 20) % 10] || s[v] || s[0]) }
  function depthOf(vals) { var last = 0; vals.forEach(function (v, i) { if (v !== null) last = i }); return Math.floor(Math.log2(last + 1)) + 1 }

  /* ---------- Fast and slow pointers: find where a loop starts ---------- */
  V.register('fast-slow', {
    title: 'Fast and slow pointers: find where a linked list loops back',
    code: [
      'def cycle_start(head):',
      '    slow = fast = head',
      '    while fast and fast.next:',
      '        slow, fast = slow.next, fast.next.next',
      '        if slow is fast:             # they met inside the loop',
      '            slow = head',
      '            while slow is not fast:',
      '                slow, fast = slow.next, fast.next',
      '            return slow              # first node of the loop',
      '    return None'
    ],
    run: function () {
      // 0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> back to 3
      var n = 8, entry = 3, next = [], r = new Rec()
      for (var i = 0; i < n; i++) next[i] = i + 1
      next[n - 1] = entry
      var nodes = [], edges = []
      var loop = [3, 4, 5, 6, 7], cx = 520, cy = 140, rad = 110
      for (var k = 0; k < entry; k++) nodes.push({ id: 'n' + k, label: k, x: 60 + k * 110, y: cy, r: 20 })
      loop.forEach(function (id, j) {
        var ang = Math.PI - j * 2 * Math.PI / loop.length
        nodes.push({ id: 'n' + id, label: id, x: cx + rad * Math.cos(ang), y: cy - rad * Math.sin(ang), r: 20 })
      })
      for (var e = 0; e < n; e++) edges.push({ a: 'n' + e, b: 'n' + next[e], dir: true, key: 'e' + e })
      function panels(slow, fast, phase, extra) {
        var ns = {}, subs = {}
        if (slow === fast) { ns['n' + slow] = 'match'; subs['n' + slow] = 'slow + fast' }
        else { ns['n' + slow] = 'active'; ns['n' + fast] = 'focus'; subs['n' + slow] = 'slow'; subs['n' + fast] = 'fast' }
        return [
          { type: 'graph', w: 720, h: 290, nodes: nodes, edges: edges, nodeStates: ns, subs: subs },
          { type: 'vars', items: [['phase', phase]].concat(extra || []) }
        ]
      }
      var slow = 0, fast = 0, steps = 0
      r.add('Both pointers start at the head. slow moves 1 step at a time, fast moves 2.', 1, panels(slow, fast, 'find a meeting point'))
      while (true) {
        slow = next[slow]; fast = next[next[fast]]; steps++
        if (slow === fast) { r.add('They meet at node ' + slow + ' after ' + steps + ' steps. Inside a loop the fast one gains 1 step each move, so it must catch the slow one.', [3, 4], panels(slow, fast, 'met')); break }
        r.add('Step ' + steps + ': slow → ' + slow + ', fast → ' + fast + '.', 3, panels(slow, fast, 'find a meeting point'))
      }
      slow = 0
      r.add('Move slow back to the head. Keep fast at the meeting point. Now both move 1 step at a time.', 5, panels(slow, fast, 'find the loop start'))
      while (slow !== fast) {
        slow = next[slow]; fast = next[fast]
        r.add(slow === fast ? 'They meet again at node ' + slow + ': that is where the loop starts.' : 'slow → ' + slow + ', fast → ' + fast + '.', [6, 7], panels(slow, fast, 'find the loop start'))
      }
      r.add('Why it works: the distance from the head to the loop start equals the distance from the meeting point to the loop start (going around the loop). O(n) time, O(1) memory.', 8, panels(slow, fast, 'done', [['loop starts at', slow, 'match']]))
      return r.frames
    }
  })

  /* ---------- In-place linked list reversal ---------- */
  V.register('linked-list-reversal', {
    title: 'Reverse a linked list in place',
    code: [
      'def reverse(head):',
      '    prev, cur = None, head',
      '    while cur:',
      '        nxt = cur.next        # remember the rest of the list',
      '        cur.next = prev       # flip this arrow',
      '        prev, cur = cur, nxt  # step forward',
      '    return prev               # the old tail is the new head'
    ],
    input: { label: 'Values', value: '1, 2, 3, 4, 5', hint: 'Up to 6 values.' },
    run: function (input) {
      var vals = nums(input, 6), n = vals.length, next = [], r = new Rec()
      for (var i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : 'none'
      var gap = 600 / (n + 1)
      var nodes = [{ id: 'none', label: 'None', x: 40, y: 80, shape: 'box', w: 64, h: 40 }]
      vals.forEach(function (v, i) { nodes.push({ id: 'n' + i, label: v, x: 60 + (i + 1) * gap, y: 80, r: 22 }) })
      function panels(prev, cur, nxt, line) {
        var edges = []
        for (var k = 0; k < n; k++) if (next[k] !== undefined) edges.push({ a: 'n' + k, b: next[k] === 'none' ? 'none' : 'n' + next[k], dir: true, key: 'e' + k })
        var subs = {}, ns = {}
        function tag(id, name, st) { if (id === undefined || id === null) return; var key = id === 'none' ? 'none' : 'n' + id; subs[key] = subs[key] ? subs[key] + ', ' + name : name; if (st && !ns[key]) ns[key] = st }
        tag(cur, 'cur', 'active'); tag(prev, 'prev', 'done'); tag(nxt, 'nxt', 'focus')
        return [{ type: 'graph', w: 720, h: 150, nodes: nodes, edges: edges, nodeStates: ns, subs: subs }]
      }
      var prev = 'none', cur = 0
      r.add('prev starts at None, cur at the head.', 1, panels(prev, cur))
      while (cur !== 'none') {
        var nxt = next[cur]
        r.add('Save nxt = ' + (nxt === 'none' ? 'None' : 'node ' + vals[nxt]) + ' before we break the link.', 3, panels(prev, cur, nxt))
        next[cur] = prev
        r.add('Point node ' + vals[cur] + ' back to ' + (prev === 'none' ? 'None' : 'node ' + vals[prev]) + '.', 4, panels(prev, cur, nxt))
        prev = cur; cur = nxt
        r.add('Step forward: prev = node ' + vals[prev] + ', cur = ' + (cur === 'none' ? 'None' : 'node ' + vals[cur]) + '.', 5, panels(prev, cur))
      }
      r.add('cur is None. prev (node ' + vals[prev] + ') is the new head. Every arrow was flipped once: O(n) time, O(1) memory.', 6, panels(prev))
      return r.frames
    }
  })

  /* ---------- Tree BFS: level by level ---------- */
  V.register('tree-bfs', {
    title: 'Breadth-first search on a tree: one level at a time',
    code: [
      'def level_order(root):',
      '    out, q = [], deque([root])',
      '    while q:',
      '        level = []',
      '        for _ in range(len(q)):      # exactly this level',
      '            node = q.popleft()',
      '            level.append(node.val)',
      '            if node.left: q.append(node.left)',
      '            if node.right: q.append(node.right)',
      '        out.append(level)',
      '    return out'
    ],
    run: function () {
      var vals = [1, 2, 3, 4, 5, 6, 7, null, 8, null, null, 9], r = new Rec()
      var t = treeNodes(vals, 720, 66), q = [0], out = [], done = {}
      function panels(cur, level) {
        var ns = {}
        Object.keys(done).forEach(function (i) { ns['t' + i] = 'done' })
        q.forEach(function (i) { ns['t' + i] = 'visited' })
        if (cur !== undefined) ns['t' + cur] = 'active'
        return [
          { type: 'graph', w: 720, h: 30 + depthOf(vals) * 66, nodes: t.nodes, edges: t.edges, nodeStates: ns },
          { type: 'list', label: 'Queue (front → back)', items: q.map(function (i) { return vals[i] }), keys: q.slice() },
          { type: 'list', id: 'lv', label: 'Current level', items: level || [] },
          { type: 'list', id: 'out', label: 'Levels so far', items: out.map(function (l) { return '[' + l.join(', ') + ']' }) }
        ]
      }
      r.add('Start with the root in the queue.', 1, panels())
      while (q.length) {
        var size = q.length, level = []
        r.add('The queue holds exactly one level: ' + size + ' node' + (size > 1 ? 's' : '') + '.', [3, 4], panels(undefined, level))
        for (var s = 0; s < size; s++) {
          var i = q.shift()
          level.push(vals[i]); done[i] = true
          var kids = [2 * i + 1, 2 * i + 2].filter(function (c) { return c < vals.length && vals[c] !== null })
          kids.forEach(function (c) { q.push(c) })
          r.add('Take ' + vals[i] + '. ' + (kids.length ? 'Add its children ' + kids.map(function (c) { return vals[c] }).join(' and ') + ' to the back.' : 'It has no children.'), [5, 6, 7, 8], panels(i, level))
        }
        out.push(level)
        r.add('Level done: [' + level.join(', ') + '].', 9, panels(undefined, level))
      }
      r.add('Every node entered and left the queue once: O(n). The same loop gives right-side view, zigzag order and minimum depth.', 10, panels())
      return r.frames
    }
  })

  /* ---------- Tree DFS: maximum path sum (bottom-up) ---------- */
  V.register('tree-dfs', {
    title: 'Depth-first search, bottom-up: the best path sum anywhere in a tree',
    code: [
      'def max_path_sum(root):',
      '    best = float("-inf")',
      '    def gain(node):          # best sum going down from node',
      '        nonlocal best',
      '        if not node: return 0',
      '        left = max(gain(node.left), 0)',
      '        right = max(gain(node.right), 0)',
      '        best = max(best, node.val + left + right)',
      '        return node.val + max(left, right)',
      '    gain(root)',
      '    return best'
    ],
    run: function () {
      var vals = [-10, 9, 20, null, null, 15, 7, null, null, null, null, -4, 6], r = new Rec()
      var t = treeNodes(vals, 720, 70), subs = {}, best = -Infinity, state = {}
      function panels(cur, extra) {
        var ns = {}
        Object.keys(state).forEach(function (k) { ns[k] = state[k] })
        if (cur !== undefined) ns['t' + cur] = extra || 'active'
        return [
          { type: 'graph', w: 720, h: 30 + depthOf(vals) * 70 + 10, nodes: t.nodes, edges: t.edges, nodeStates: ns, subs: JSON.parse(JSON.stringify(subs)) },
          { type: 'vars', items: [['best', best === -Infinity ? '−∞' : best, 'focus']] }
        ]
      }
      function has(i) { return i < vals.length && vals[i] !== null }
      function gain(i) {
        if (!has(i)) return 0
        state['t' + i] = 'visited'
        r.add('Visit ' + vals[i] + '. First ask both children for their best downward sum.', [2, 4], panels(i))
        var L = Math.max(gain(2 * i + 1), 0), R = Math.max(gain(2 * i + 2), 0)
        var through = vals[i] + L + R
        if (through > best) best = through
        var up = vals[i] + Math.max(L, R)
        subs['t' + i] = 'gives ' + up
        state['t' + i] = 'done'
        r.add('At ' + vals[i] + ': left gives ' + L + ', right gives ' + R + ' (negatives count as 0). A path bending here sums to ' + through + '. best = ' + best + '. Return ' + up + ' upward (one side only).', [5, 6, 7, 8], panels(i, 'focus'))
        return up
      }
      r.add('A path can bend at one node. Each node returns the best straight path going down, and checks the best bent path through itself.', [1, 9], panels())
      gain(0)
      r.add('Answer: ' + best + '. Each node is visited once: O(n) time, O(height) stack space.', 10, panels())
      return r.frames
    }
  })

  /* ---------- Backtracking: all subsets ---------- */
  V.register('backtracking', {
    title: 'Backtracking: choose, explore, undo',
    code: [
      'def subsets(nums):',
      '    out, path = [], []',
      '    def go(i):',
      '        if i == len(nums):',
      '            out.append(path[:])',
      '            return',
      '        path.append(nums[i])     # choose nums[i]',
      '        go(i + 1)',
      '        path.pop()               # undo the choice',
      '        go(i + 1)                # skip nums[i]',
      '    go(0)',
      '    return out'
    ],
    run: function () {
      var a = [1, 2, 3], r = new Rec(), out = [], path = [], nodes = [], edges = [], state = {}
      // decision tree: node id = string of y/n choices
      function build(id, depth, x0, x1) {
        var label = id === '' ? '{}' : '{' + a.filter(function (_, k) { return id[k] === 'y' }).join(',') + '}'
        nodes.push({ id: 'd' + id, label: label, x: (x0 + x1) / 2, y: 26 + depth * 70, r: 21 })
        if (depth === a.length) return
        var mid = (x0 + x1) / 2
        build(id + 'y', depth + 1, x0, mid); edges.push({ a: 'd' + id, b: 'd' + id + 'y', key: id + 'y', label: '+' + a[depth] })
        build(id + 'n', depth + 1, mid, x1); edges.push({ a: 'd' + id, b: 'd' + id + 'n', key: id + 'n', label: 'skip' })
      }
      build('', 0, 0, 720)
      function panels(cur) {
        var ns = {}, es = {}
        Object.keys(state).forEach(function (k) { ns['d' + k] = state[k] })
        if (cur !== undefined) {
          ns['d' + cur] = 'active'
          for (var k = 1; k <= cur.length; k++) es[cur.slice(0, k)] = 'active'
        }
        return [
          { type: 'graph', w: 720, h: 26 + a.length * 70 + 30, nodes: nodes, edges: edges, nodeStates: ns, edgeStates: es },
          { type: 'list', label: 'path', items: path.slice(), empty: 'empty' },
          { type: 'list', id: 'o', label: 'Subsets found', items: out.map(function (s) { return '{' + s.join(',') + '}' }) }
        ]
      }
      function go(i, id) {
        state[id] = 'visited'
        if (i === a.length) {
          out.push(path.slice()); state[id] = 'done'
          r.add('All numbers decided. Save {' + path.join(',') + '}.', [3, 4, 5], panels(id))
          return
        }
        path.push(a[i])
        r.add('Choose ' + a[i] + '. path = [' + path.join(', ') + '].', 6, panels(id + 'y'))
        go(i + 1, id + 'y')
        path.pop()
        r.add('Undo: take ' + a[i] + ' back out. path = [' + path.join(', ') + '].', 8, panels(id))
        r.add('Now explore without ' + a[i] + '.', 9, panels(id + 'n'))
        go(i + 1, id + 'n')
        state[id] = 'done'
      }
      r.add('Each level of the tree decides one number: take it or skip it. A full path down is one subset.', [1, 2], panels(''))
      go(0, '')
      r.add('2³ = 8 subsets. Backtracking is a depth-first walk of this tree; "undo" lets one path list serve every branch.', 11, panels())
      return r.frames
    }
  })

  /* ---------- Heaps: k largest with a min-heap ---------- */
  function heapGraph(h, label, highlight, warn) {
    var nodes = [], edges = []
    h.forEach(function (v, i) {
      var d = Math.floor(Math.log2(i + 1)), pos = i + 1 - Math.pow(2, d)
      nodes.push({ id: 'h' + i, label: v, x: (pos + 0.5) * 360 / Math.pow(2, d) + 180, y: 26 + d * 62, r: 19 })
      if (i) edges.push({ a: 'h' + Math.floor((i - 1) / 2), b: 'h' + i, key: 'h' + i })
    })
    var ns = {}
    ;(highlight || []).forEach(function (i) { ns['h' + i] = 'active' })
    if (warn !== undefined) ns['h' + warn] = 'warn'
    if (h.length) ns.h0 = ns.h0 || 'focus'
    return { type: 'graph', label: label, w: 720, h: 26 + 3 * 62, nodes: nodes, edges: edges, nodeStates: ns }
  }
  V.register('heaps-top-k', {
    title: 'Min-heap of size k: keep the k largest values',
    code: [
      'def k_largest(nums, k):',
      '    heap = []                     # min-heap: smallest on top',
      '    for x in nums:',
      '        heapq.heappush(heap, x)',
      '        if len(heap) > k:',
      '            heapq.heappop(heap)   # drop the smallest',
      '    return heap                   # heap[0] = k-th largest'
    ],
    input: { label: 'Numbers | k', value: '5, 1, 9, 3, 7, 8, 2, 6 | 3', hint: 'Up to 12 numbers, k up to 7.' },
    run: function (input) {
      var p = String(input).split('|'), a = nums(p[0], 12), k = p[1] ? nums(p[1], 1)[0] : 3
      if (k < 1 || k > 7) throw new Error('Choose k from 1 to 7.')
      var h = [], r = new Rec()
      function up(i) { while (i > 0) { var par = Math.floor((i - 1) / 2); if (h[par] <= h[i]) break; var t = h[par]; h[par] = h[i]; h[i] = t; i = par } return i }
      function down(i) { for (;;) { var l = 2 * i + 1, rr = l + 1, m = i; if (l < h.length && h[l] < h[m]) m = l; if (rr < h.length && h[rr] < h[m]) m = rr; if (m === i) return; var t = h[m]; h[m] = h[i]; h[i] = t; i = m } }
      function panels(x, hl, warn) {
        var st = {}
        if (x !== undefined) st[x] = 'active'
        return [
          { type: 'array', label: 'Stream', values: a, states: st, pointers: x !== undefined ? { x: x } : {} },
          heapGraph(h.slice(), 'Min-heap (top = smallest of the kept values)', hl, warn)
        ]
      }
      r.add('Keep at most k = ' + k + ' values in a min-heap. The top is the weakest of the current best ' + k + ', so it is the one to drop.', 1, panels())
      a.forEach(function (x, i) {
        h.push(x)
        var at = up(h.length - 1)
        r.add('Push ' + x + '. It bubbles up while it is smaller than its parent.', [2, 3], panels(i, [at]))
        if (h.length > k) {
          var small = h[0]
          r.add('The heap has ' + h.length + ' values, one too many. Remove the top: ' + small + '.', 4, panels(i, [], 0))
          h[0] = h[h.length - 1]; h.pop(); down(0)
          r.add(small + ' is gone. The last value moved to the top and sank to its place.', 5, panels(i))
        }
      })
      var sorted = h.slice().sort(function (x, y) { return y - x })
      r.add('The ' + k + ' largest: ' + sorted.join(', ') + '. The top, ' + h[0] + ', is the ' + ordinal(k) + ' largest. O(n log k) time, O(k) memory.', 6, panels())
      return r.frames
    }
  })

  /* ---------- Two heaps: running median ---------- */
  V.register('two-heaps', {
    title: 'Two heaps: the median of a growing stream',
    code: [
      'def add(x):',
      '    heappush(low, -x)                 # low: max-heap of the smaller half',
      '    heappush(high, -heappop(low))     # move low\'s largest to high',
      '    if len(high) > len(low):',
      '        heappush(low, -heappop(high)) # keep low the same size or one bigger',
      'def median():',
      '    if len(low) > len(high): return -low[0]',
      '    return (-low[0] + high[0]) / 2'
    ],
    input: { label: 'Stream', value: '5, 15, 1, 3, 8, 7, 9, 10', hint: 'Up to 10 numbers.' },
    run: function (input) {
      var a = nums(input, 10), low = [], high = [], r = new Rec(), med = '-'
      function desc(x) { return x.slice().sort(function (p, q) { return q - p }) }
      function asc(x) { return x.slice().sort(function (p, q) { return p - q }) }
      function panels(i, moved) {
        var st = {}
        if (i !== undefined) st[i] = 'active'
        var lo = desc(low), hi = asc(high)
        return [
          { type: 'array', label: 'Stream', values: a, states: st, pointers: i !== undefined ? { x: i } : {} },
          { type: 'list', label: 'low: smaller half, max on the left (max-heap)', items: lo, states: lo.length ? { 0: moved === 'low' ? 'warn' : 'focus' } : {} },
          { type: 'list', id: 'hi', label: 'high: bigger half, min on the left (min-heap)', items: hi, states: hi.length ? { 0: moved === 'high' ? 'warn' : 'focus' } : {} },
          { type: 'vars', items: [['median', med, 'focus']] }
        ]
      }
      r.add('Split the numbers into a smaller half and a bigger half. The median sits at the tops of the two heaps.', [0, 5], panels())
      a.forEach(function (x, i) {
        low.push(x)
        r.add('Add ' + x + ' to low.', 1, panels(i))
        var m = Math.max.apply(null, low); low.splice(low.indexOf(m), 1); high.push(m)
        r.add('Move the largest of low (' + m + ') to high, so every value in low ≤ every value in high.', 2, panels(i, 'high'))
        if (high.length > low.length) {
          var s = Math.min.apply(null, high); high.splice(high.indexOf(s), 1); low.push(s)
          r.add('high is now bigger, so move its smallest (' + s + ') back to low.', [3, 4], panels(i, 'low'))
        }
        med = low.length > high.length ? Math.max.apply(null, low) : (Math.max.apply(null, low) + Math.min.apply(null, high)) / 2
        r.add('Median after ' + (i + 1) + ' number' + (i ? 's' : '') + ': ' + med + '.', [6, 7], panels(i))
      })
      r.add('Each add is O(log n) and reading the median is O(1).', 7, panels())
      return r.frames
    }
  })

  /* ---------- K-way merge ---------- */
  V.register('k-way-merge', {
    title: 'K-way merge: combine k sorted lists with a heap',
    code: [
      'def merge_k(lists):',
      '    heap = [(l[0], i, 0) for i, l in enumerate(lists) if l]',
      '    heapq.heapify(heap)',
      '    out = []',
      '    while heap:',
      '        val, i, j = heapq.heappop(heap)    # smallest front value',
      '        out.append(val)',
      '        if j + 1 < len(lists[i]):',
      '            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))',
      '    return out'
    ],
    run: function () {
      var lists = [[1, 4, 9, 12], [2, 3, 10, 11], [5, 6, 7, 8]], r = new Rec(), ptr = [0, 0, 0], out = []
      function front() { return lists.map(function (l, i) { return ptr[i] < l.length ? { v: l[ptr[i]], i: i } : null }).filter(Boolean).sort(function (x, y) { return x.v - y.v }) }
      function panels(pick) {
        var st = {}
        lists.forEach(function (l, i) {
          l.forEach(function (_, j) { if (j < ptr[i]) st[i + ',' + j] = 'done' })
          if (ptr[i] < l.length) st[i + ',' + ptr[i]] = pick === i ? 'active' : 'visited'
        })
        var f = front()
        return [
          { type: 'grid', label: 'Three sorted lists (front of each in the heap)', rows: lists, states: st, rowLabels: ['list 0', 'list 1', 'list 2'], cellSize: 48 },
          { type: 'list', label: 'Heap (smallest first)', items: f.map(function (x) { return x.v + ' (list ' + x.i + ')' }), keys: f.map(function (x) { return x.i + '_' + ptr[x.i] }), states: f.length ? { 0: 'focus' } : {} },
          { type: 'list', id: 'out', label: 'Merged output', items: out.slice() }
        ]
      }
      r.add('Put the first value of every list in a min-heap. The smallest of all remaining values is always one of these fronts.', [1, 2], panels())
      while (front().length) {
        var f = front()[0]
        r.add('Pop the smallest front: ' + f.v + ' from list ' + f.i + '.', 5, panels(f.i))
        out.push(f.v); ptr[f.i]++
        r.add(ptr[f.i] < lists[f.i].length ? 'Add it to the output and push the next value of list ' + f.i + ' (' + lists[f.i][ptr[f.i]] + ').' : 'Add it to the output. List ' + f.i + ' is empty now.', [6, 7, 8], panels())
      }
      r.add('Done. With N values in total and k lists, each value goes through a heap of size k: O(N log k).', 9, panels())
      return r.frames
    }
  })

  /* ---------- Trie: insert words, check a prefix ---------- */
  V.register('trie', {
    title: 'Trie: share prefixes, check them letter by letter',
    code: [
      'def insert(root, word):',
      '    node = root',
      '    for ch in word:',
      '        if ch not in node.kids:',
      '            node.kids[ch] = Node()',
      '        node = node.kids[ch]',
      '    node.end = True               # a word ends here',
      '',
      'def starts_with(root, prefix):',
      '    node = root',
      '    for ch in prefix:',
      '        if ch not in node.kids: return False',
      '        node = node.kids[ch]',
      '    return True'
    ],
    run: function () {
      var words = ['car', 'cat', 'cart', 'care', 'dog', 'do'], queries = ['ca', 'cab', 'do'], r = new Rec()
      // final trie to compute positions
      var full = { id: '', kids: {} }
      words.forEach(function (w) { var n = full; for (var c of w) { n.kids[c] = n.kids[c] || { id: n.id + c, kids: {} }; n = n.kids[c] } })
      var pos = {}, leaf = 0, maxD = 0
      ;(function place(n, d) {
        maxD = Math.max(maxD, d)
        var ks = Object.keys(n.kids).sort()
        if (!ks.length) { pos[n.id] = { x: leaf++, y: d }; return }
        ks.forEach(function (k) { place(n.kids[k], d + 1) })
        var xs = ks.map(function (k) { return pos[n.kids[k].id].x })
        pos[n.id] = { x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: d }
      })(full, 0)
      var colW = 680 / Math.max(leaf - 1, 1)
      var have = { '': true }, ends = {}
      function panels(path, mode, word) {
        var nodes = [], edges = [], ns = {}
        Object.keys(have).forEach(function (id) {
          nodes.push({ id: 'r' + id, label: id === '' ? 'root' : id[id.length - 1], x: 20 + pos[id].x * colW, y: 26 + pos[id].y * 62, r: id === '' ? 24 : 18 })
          if (id !== '') edges.push({ a: 'r' + id.slice(0, -1), b: 'r' + id, key: id })
          if (ends[id]) ns['r' + id] = 'done'
        })
        ;(path || []).forEach(function (id, k) { ns['r' + id] = k === path.length - 1 ? (mode === 'warn' ? 'warn' : 'active') : 'visited' })
        return [
          { type: 'graph', w: 720, h: 26 + maxD * 62 + 30, nodes: nodes, edges: edges, nodeStates: ns },
          { type: 'vars', items: [[mode === 'search' || mode === 'warn' || mode === 'found' ? 'checking' : 'inserting', word || '-']] }
        ]
      }
      r.add('Start with an empty root. Green nodes mark where a whole word ends.', 0, panels())
      words.forEach(function (w) {
        var id = '', path = ['']
        for (var c of w) {
          id += c
          var isNew = !have[id]
          have[id] = true
          path.push(id)
          r.add((isNew ? 'Add a new node for "' + c + '"' : 'Reuse the existing "' + c + '"') + ' (prefix "' + id + '").', isNew ? [3, 4, 5] : [2, 5], panels(path, 'insert', w))
        }
        ends[id] = true
        r.add('Mark the end of "' + w + '".', 6, panels(path, 'insert', w))
      })
      queries.forEach(function (q) {
        var id = '', path = ['']
        for (var c of q) {
          if (!have[id + c]) { r.add('"' + q + '": no child "' + c + '" under "' + (id || 'root') + '". No word starts with "' + q + '".', 11, panels(path, 'warn', q)); return }
          id += c; path.push(id)
          r.add('"' + q + '": follow "' + c + '".', 12, panels(path, 'search', q))
        }
        r.add('Every letter of "' + q + '" was found, so some word starts with it.', 13, panels(path, 'found', q))
      })
      r.add('Insert and prefix check both cost O(length of the word), however many words are stored.', 13, panels())
      return r.frames
    }
  })

  /* ---------- Grid DFS: count islands ---------- */
  V.register('islands', {
    title: 'Grid DFS: count islands by sinking each one',
    code: [
      'def num_islands(grid):',
      '    count = 0',
      '    def sink(r, c):',
      '        if not (0 <= r < R and 0 <= c < C) or grid[r][c] != "1":',
      '            return',
      '        grid[r][c] = "#"               # mark as seen',
      '        for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):',
      '            sink(r + dr, c + dc)',
      '    for r in range(R):',
      '        for c in range(C):',
      '            if grid[r][c] == "1":',
      '                count += 1',
      '                sink(r, c)',
      '    return count'
    ],
    run: function () {
      var g = [
        '11000110',
        '11010100',
        '00010001',
        '01100011',
        '01000000'
      ].map(function (s) { return s.split('') })
      var R = g.length, C = g[0].length, r = new Rec(), count = 0, owner = {}
      function panels(cr, cc, scan) {
        var st = {}
        for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) {
          if (g[i][j] === '1') st[i + ',' + j] = 'solid'
          else if (g[i][j] === '#') st[i + ',' + j] = owner[i + ',' + j] === count ? 'focus' : 'done'
        }
        if (cr !== undefined) st[cr + ',' + cc] = scan ? 'visited' : 'active'
        var rows = g.map(function (row, i) { return row.map(function (v, j) { return v === '#' ? owner[i + ',' + j] : v === '1' ? '' : '' }) })
        return [
          { type: 'grid', label: 'Land is dark; each island gets its number as it is sunk', rows: rows, states: st, cellSize: 44 },
          { type: 'vars', items: [['islands', count, 'focus']] }
        ]
      }
      function sink(i, j) {
        if (i < 0 || j < 0 || i >= R || j >= C || g[i][j] !== '1') return
        g[i][j] = '#'; owner[i + ',' + j] = count
        r.add('Sink (' + i + ', ' + j + ') and spread to its four neighbours.', [5, 6, 7], panels(i, j))
        sink(i + 1, j); sink(i - 1, j); sink(i, j + 1); sink(i, j - 1)
      }
      r.add('Scan every cell. Each time we hit unseen land, that is a new island: sink all of it so it is never counted twice.', [8, 9], panels())
      for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) {
        if (g[i][j] === '1') {
          count++
          r.add('New land at (' + i + ', ' + j + '). Island ' + count + '.', [10, 11], panels(i, j, true))
          sink(i, j)
        }
      }
      r.add(count + ' islands. Every cell is looked at a constant number of times: O(R × C).', 13, panels())
      return r.frames
    }
  })

  /* ---------- Multi-source BFS: rotting oranges ---------- */
  V.register('grid-bfs', {
    title: 'Multi-source BFS: minutes until every orange rots',
    code: [
      'def minutes_to_rot(grid):',
      '    q = deque(all cells with 2)          # every rotten orange starts at once',
      '    fresh = number of cells with 1',
      '    minutes = 0',
      '    while q and fresh:',
      '        for _ in range(len(q)):          # one minute = one layer',
      '            r, c = q.popleft()',
      '            for nr, nc in neighbours(r, c):',
      '                if grid[nr][nc] == 1:',
      '                    grid[nr][nc] = 2; fresh -= 1',
      '                    q.append((nr, nc))',
      '        minutes += 1',
      '    return minutes if fresh == 0 else -1'
    ],
    run: function () {
      var g = [[2, 1, 1, 0, 1], [1, 1, 0, 1, 1], [0, 1, 1, 1, 0], [0, 0, 0, 1, 2]], R = 4, C = 5, r = new Rec()
      var q = [], fresh = 0, minutes = 0, when = {}
      for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) { if (g[i][j] === 2) { q.push([i, j]); when[i + ',' + j] = 0 } if (g[i][j] === 1) fresh++ }
      function panels(newOnes) {
        var st = {}, rows = []
        for (var i = 0; i < R; i++) { var row = []; for (var j = 0; j < C; j++) {
          var k = i + ',' + j
          if (g[i][j] === 2) { st[k] = when[k] === minutes && newOnes ? 'warn' : 'done'; row.push(when[k] + 'm') }
          else if (g[i][j] === 1) { st[k] = 'match'; row.push('') }
          else { st[k] = 'dim'; row.push('') }
        } rows.push(row) }
        return [
          { type: 'grid', label: 'Rotten (with the minute it rotted), fresh (green), empty (grey)', rows: rows, states: st, cellSize: 50 },
          { type: 'vars', items: [['minute', minutes, 'focus'], ['fresh left', fresh]] }
        ]
      }
      r.add('Put every rotten orange in the queue at the start. They all spread at the same time, so BFS starts from all of them together.', [1, 2, 3], panels())
      while (q.length && fresh) {
        var size = q.length, next = []
        for (var s = 0; s < size; s++) {
          var cur = q.shift()
          ;[[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var a = cur[0] + d[0], b = cur[1] + d[1]
            if (a >= 0 && b >= 0 && a < R && b < C && g[a][b] === 1) { g[a][b] = 2; fresh--; next.push([a, b]) }
          })
        }
        minutes++
        next.forEach(function (c) { when[c[0] + ',' + c[1]] = minutes; q.push(c) })
        r.add('Minute ' + minutes + ': ' + next.length + ' orange' + (next.length === 1 ? '' : 's') + ' next to rotten ones turn rotten.', [5, 6, 7, 8, 9, 10, 11], panels(true))
      }
      r.add(fresh === 0 ? 'No fresh oranges left after ' + minutes + ' minutes. Each cell is processed once: O(R × C).' : fresh + ' fresh orange(s) can never be reached, so the answer is −1.', 12, panels())
      return r.frames
    }
  })

  /* ---------- Topological sort (Kahn) ---------- */
  V.register('topological-sort', {
    title: 'Topological sort: an order that respects every prerequisite',
    code: [
      'def topo_order(n, edges):',
      '    indeg = [0] * n',
      '    for a, b in edges: graph[a].append(b); indeg[b] += 1',
      '    q = deque(i for i in range(n) if indeg[i] == 0)',
      '    order = []',
      '    while q:',
      '        u = q.popleft()',
      '        order.append(u)',
      '        for v in graph[u]:',
      '            indeg[v] -= 1                # one prerequisite done',
      '            if indeg[v] == 0:',
      '                q.append(v)',
      '    return order if len(order) == n else []   # [] means a cycle'
    ],
    run: function () {
      var names = ['Python', 'Git', 'Data structures', 'Web basics', 'Algorithms', 'Backend', 'System design']
      var E = [[0, 2], [2, 4], [0, 5], [3, 5], [1, 5], [4, 6], [5, 6]]
      var P = [[90, 60], [90, 200], [300, 60], [300, 200], [510, 60], [510, 200], [650, 130]]
      var n = names.length, indeg = names.map(function () { return 0 }), adj = names.map(function () { return [] }), r = new Rec()
      E.forEach(function (e) { adj[e[0]].push(e[1]); indeg[e[1]]++ })
      var nodes = names.map(function (nm, i) { return { id: 'c' + i, label: nm, x: P[i][0], y: P[i][1], shape: 'box', w: 128, h: 46 } })
      var edges = E.map(function (e) { return { a: 'c' + e[0], b: 'c' + e[1], dir: true, key: e[0] + '_' + e[1] } })
      var q = [], order = [], removed = {}
      function panels(u) {
        var ns = {}, es = {}, subs = {}
        names.forEach(function (_, i) { subs['c' + i] = removed[i] ? '' : 'waits on ' + indeg[i] })
        order.forEach(function (i) { ns['c' + i] = 'done' })
        q.forEach(function (i) { ns['c' + i] = 'visited' })
        if (u !== undefined) { ns['c' + u] = 'active'; adj[u].forEach(function (v) { es[u + '_' + v] = 'active' }) }
        E.forEach(function (e) { if (removed[e[0]] && e[0] !== u) es[e[0] + '_' + e[1]] = 'dim' })
        return [
          { type: 'graph', w: 720, h: 270, nodes: nodes, edges: edges, nodeStates: ns, edgeStates: es, subs: subs },
          { type: 'list', label: 'Ready queue (nothing left to wait on)', items: q.map(function (i) { return names[i] }), keys: q.slice() },
          { type: 'list', id: 'o', label: 'Order', items: order.map(function (i) { return names[i] }) }
        ]
      }
      r.add('An arrow A → B means "learn A before B". Count how many arrows point into each topic.', [1, 2], panels())
      names.forEach(function (_, i) { if (!indeg[i]) q.push(i) })
      r.add('Topics with nothing to wait on can start now.', 3, panels())
      while (q.length) {
        var u = q.shift()
        order.push(u); removed[u] = true
        r.add('Take ' + names[u] + ' and add it to the order.', [6, 7], panels(u))
        adj[u].forEach(function (v) {
          indeg[v]--
          if (!indeg[v]) q.push(v)
        })
        r.add('Every topic after ' + names[u] + ' waits on one fewer thing. ' + (adj[u].filter(function (v) { return !indeg[v] }).map(function (v) { return names[v] }).join(' and ') || 'Nothing new') + (adj[u].some(function (v) { return !indeg[v] }) ? ' can start now.' : ' becomes ready.'), [8, 9, 10, 11], panels())
      }
      r.add('All ' + n + ' topics are ordered. If some were never ready, the prerequisites would form a cycle. O(V + E).', 12, panels())
      return r.frames
    }
  })

  /* ---------- Union-find ---------- */
  V.register('union-find', {
    title: 'Union-find: merge groups and spot the edge that makes a cycle',
    code: [
      'def find(x):',
      '    while parent[x] != x:',
      '        parent[x] = parent[parent[x]]   # path halving',
      '        x = parent[x]',
      '    return x',
      '',
      'def union(a, b):',
      '    ra, rb = find(a), find(b)',
      '    if ra == rb: return False          # already joined: a cycle',
      '    if size[ra] < size[rb]: ra, rb = rb, ra',
      '    parent[rb] = ra; size[ra] += size[rb]',
      '    return True'
    ],
    run: function () {
      var n = 7, parent = [], size = [], r = new Rec(), links = [[0, 1], [2, 3], [4, 5], [1, 3], [5, 6], [3, 6], [0, 2]]
      for (var i = 0; i < n; i++) { parent[i] = i; size[i] = 1 }
      var nodes = []
      for (var k = 0; k < n; k++) nodes.push({ id: 'u' + k, label: k, x: 60 + k * 100, y: 160, r: 21 })
      var joined = []
      function panels(hl, warn) {
        var edges = [], ns = {}
        joined.forEach(function (e, j) { edges.push({ a: 'u' + e[0], b: 'u' + e[1], key: 'j' + j, dir: false }) })
        for (var i = 0; i < n; i++) if (parent[i] !== i) edges.push({ a: 'u' + i, b: 'u' + parent[i], dir: true, key: 'p' + i })
        var es = {}
        joined.forEach(function (_, j) { es['j' + j] = 'dim' })
        for (var x = 0; x < n; x++) if (parent[x] === x) ns['u' + x] = 'focus'
        ;(hl || []).forEach(function (x) { ns['u' + x] = 'active' })
        if (warn) { warn.forEach(function (x) { ns['u' + x] = 'warn' }) }
        // lift roots up so the forest reads top-down
        var depth = []
        for (var y = 0; y < n; y++) { var d = 0, z = y; while (parent[z] !== z) { z = parent[z]; d++ } depth[y] = d }
        var nn = nodes.map(function (nd, idx) { return { id: nd.id, label: nd.label, x: nd.x, y: 40 + depth[idx] * 80, r: 21 } })
        return [
          { type: 'graph', label: 'Arrows point to a parent; roots (green outline) name each group', w: 720, h: 230, nodes: nn, edges: edges, nodeStates: ns, edgeStates: es },
          { type: 'array', label: 'parent[]', values: parent.slice(), states: {} }
        ]
      }
      function find(x, trail) { while (parent[x] !== x) { trail.push(x); parent[x] = parent[parent[x]]; x = parent[x] } trail.push(x); return x }
      r.add('Each computer starts in its own group. Cables join groups one by one; a cable inside one group would make a loop.', [], panels())
      for (var j = 0; j < links.length; j++) {
        var a = links[j][0], b = links[j][1], ta = [], tb = []
        var ra = find(a, ta), rb = find(b, tb)
        r.add('Cable ' + a + '–' + b + ': follow parents to the roots. ' + a + ' → root ' + ra + ', ' + b + ' → root ' + rb + '.', [0, 1, 2, 3, 4, 7], panels(ta.concat(tb)))
        if (ra === rb) {
          r.add('Same root: ' + a + ' and ' + b + ' are already connected. This cable is the extra one that makes a cycle.', 8, panels([], [a, b]))
          break
        }
        if (size[ra] < size[rb]) { var t = ra; ra = rb; rb = t }
        parent[rb] = ra; size[ra] += size[rb]; joined.push([a, b])
        r.add('Different roots: hang the smaller group (root ' + rb + ') under root ' + ra + '.', [9, 10], panels([ra, rb]))
      }
      r.add('With union by size and path halving, each operation is almost O(1) (inverse Ackermann). Used for Kruskal\'s minimum spanning tree too.', 11, panels())
      return r.frames
    }
  })

  /* ---------- Dijkstra ---------- */
  V.register('dijkstra', {
    title: 'Dijkstra: shortest travel times from one place',
    code: [
      'def dijkstra(graph, src):',
      '    dist = {src: 0}',
      '    heap = [(0, src)]',
      '    while heap:',
      '        d, u = heapq.heappop(heap)',
      '        if d > dist[u]: continue          # stale entry, skip',
      '        for v, w in graph[u]:',
      '            if d + w < dist.get(v, inf):',
      '                dist[v] = d + w',
      '                heapq.heappush(heap, (d + w, v))',
      '    return dist'
    ],
    run: function () {
      var names = ['A', 'B', 'C', 'D', 'E', 'F']
      var P = [[60, 150], [230, 50], [230, 250], [430, 50], [430, 250], [620, 150]]
      var W = [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5], [2, 4, 8], [2, 3, 7], [3, 4, 1], [3, 5, 3], [4, 5, 6]]
      var adj = names.map(function () { return [] }), r = new Rec()
      W.forEach(function (e) { adj[e[0]].push([e[1], e[2], e[0] + '_' + e[1]]); adj[e[1]].push([e[0], e[2], e[0] + '_' + e[1]]) })
      var nodes = names.map(function (nm, i) { return { id: 'g' + i, label: nm, x: P[i][0], y: P[i][1], r: 22 } })
      var edges = W.map(function (e) { return { a: 'g' + e[0], b: 'g' + e[1], label: e[2], key: e[0] + '_' + e[1] } })
      var dist = [0, Infinity, Infinity, Infinity, Infinity, Infinity], via = {}, done = {}, heap = [[0, 0]]
      function panels(u, relax) {
        var ns = {}, es = {}, subs = {}
        names.forEach(function (_, i) { subs['g' + i] = dist[i] === Infinity ? '∞' : String(dist[i]) })
        Object.keys(done).forEach(function (i) { ns['g' + i] = 'done' })
        Object.keys(via).forEach(function (v) { es[via[v]] = 'best' })
        if (u !== undefined) ns['g' + u] = 'active'
        if (relax) es[relax] = 'active'
        var hp = heap.slice().sort(function (x, y) { return x[0] - y[0] })
        return [
          { type: 'graph', label: 'Numbers under each place: best known time from A', w: 720, h: 300, nodes: nodes, edges: edges, nodeStates: ns, edgeStates: es, subs: subs },
          { type: 'list', label: 'Heap of (time, place), smallest first', items: hp.map(function (x) { return x[0] + ', ' + names[x[1]] }), states: hp.length ? { 0: 'focus' } : {} }
        ]
      }
      r.add('Start at A with time 0. Every other place is ∞ for now.', [1, 2], panels())
      while (heap.length) {
        heap.sort(function (x, y) { return x[0] - y[0] })
        var top = heap.shift(), d = top[0], u = top[1]
        if (d > dist[u]) { r.add('(' + d + ', ' + names[u] + ') is stale: we already found ' + dist[u] + '. Skip it.', [4, 5], panels()); continue }
        done[u] = true
        r.add('Pop ' + names[u] + ' with time ' + d + '. This is final: any other route would pass through something at least as far.', 4, panels(u))
        adj[u].forEach(function (x) {
          var v = x[0], w = x[1]
          if (d + w < dist[v]) {
            dist[v] = d + w; via[v] = x[2]; heap.push([d + w, v])
            r.add('Through ' + names[u] + ', ' + names[v] + ' takes ' + d + ' + ' + w + ' = ' + (d + w) + '. Better: update and push.', [6, 7, 8, 9], panels(u, x[2]))
          }
        })
      }
      r.add('Shortest times from A: ' + names.map(function (nm, i) { return nm + ' ' + dist[i] }).join(', ') + '. The highlighted edges form the shortest-path tree. O((V + E) log V).', 10, panels())
      return r.frames
    }
  })

  /* ---------- 1D DP: house robber ---------- */
  V.register('house-robber', {
    title: '1D dynamic programming: best total without taking two neighbours',
    code: [
      'def best_total(vals):',
      '    take, skip = 0, 0          # best so far if we took / skipped the last one',
      '    for v in vals:',
      '        take, skip = skip + v, max(take, skip)',
      '    return max(take, skip)'
    ],
    input: { label: 'Values', value: '2, 7, 9, 3, 1, 5, 8', hint: 'Up to 12 numbers, 0 or more.' },
    run: function (input) {
      var a = nums(input, 12), dp = a.map(function () { return null }), r = new Rec(), take = 0, skip = 0
      function panels(i, from) {
        var st = {}
        if (i !== undefined) st[i] = 'active'
        if (from !== undefined && from >= 0) st[from] = 'focus'
        return [
          { type: 'array', label: 'Values', values: a, states: st, pointers: i !== undefined ? { i: i } : {} },
          { type: 'array', label: 'best[i] = best total using items 0..i', values: dp, indices: false, states: i !== undefined ? (function () { var s = {}; s[i] = 'match'; return s })() : {} },
          { type: 'vars', items: [['take', take], ['skip', skip]] }
        ]
      }
      r.add('best[i] = max(best[i − 1], best[i − 2] + value[i]): either skip item i, or take it and give up its left neighbour. We only need the last two, kept as take and skip.', 1, panels())
      a.forEach(function (v, i) {
        var nt = skip + v, ns = Math.max(take, skip)
        take = nt; skip = ns
        dp[i] = Math.max(take, skip)
        r.add('Item ' + i + ' (' + v + '): take it → ' + nt + ', or skip it → ' + ns + '. best[' + i + '] = ' + dp[i] + '.', [2, 3], panels(i, i - 2))
      })
      r.add('Answer: ' + Math.max(take, skip) + '. O(n) time, O(1) memory. Same shape as many "choose or skip" DP problems.', 4, panels())
      return r.frames
    }
  })

  /* ---------- 0/1 knapsack ---------- */
  V.register('knapsack', {
    title: '0/1 knapsack: best value that fits in the bag',
    code: [
      'def knapsack(weights, values, cap):',
      '    n = len(weights)',
      '    dp = [[0] * (cap + 1) for _ in range(n + 1)]',
      '    for i in range(1, n + 1):',
      '        w, v = weights[i - 1], values[i - 1]',
      '        for c in range(cap + 1):',
      '            dp[i][c] = dp[i - 1][c]                    # leave item i',
      '            if w <= c:',
      '                dp[i][c] = max(dp[i][c], dp[i - 1][c - w] + v)  # take it',
      '    return dp[n][cap]'
    ],
    run: function () {
      var wts = [1, 3, 4, 5], vals = [15, 50, 60, 90], cap = 8, n = wts.length, r = new Rec()
      var dp = []
      for (var i = 0; i <= n; i++) { dp.push([]); for (var c = 0; c <= cap; c++) dp[i].push(i === 0 ? 0 : null) }
      var colLabels = [], rowLabels = ['none']
      for (var c2 = 0; c2 <= cap; c2++) colLabels.push('c=' + c2)
      wts.forEach(function (w, k) { rowLabels.push('w' + w + ' $' + vals[k]) })
      function panels(ci, cc, from) {
        var st = {}
        if (ci !== undefined) { st[ci + ',' + cc] = 'active'; (from || []).forEach(function (f) { st[f] = 'focus' }) }
        return [{ type: 'grid', label: 'dp[i][c]: best value using the first i items with capacity c', rows: dp, states: st, rowLabels: rowLabels.map(function (s) { return s.length > 6 ? s.slice(0, 6) : s }), colLabels: colLabels, cellSize: 50 }]
      }
      r.add('Items (weight, value): ' + wts.map(function (w, k) { return '(' + w + ', ' + vals[k] + ')' }).join(' ') + '. Capacity ' + cap + '. Row 0 is "no items": value 0.', 2, panels())
      for (var ii = 1; ii <= n; ii++) {
        var w = wts[ii - 1], v = vals[ii - 1]
        for (var cc = 0; cc <= cap; cc++) {
          var leave = dp[ii - 1][cc], from = [(ii - 1) + ',' + cc]
          dp[ii][cc] = leave
          if (w <= cc) { var takeV = dp[ii - 1][cc - w] + v; from.push((ii - 1) + ',' + (cc - w)); if (takeV > leave) dp[ii][cc] = takeV }
          if (cc === 0 || cc === cap || w === cc || (w <= cc && dp[ii][cc] !== leave)) {
            r.add('Item ' + ii + ' (weight ' + w + ', value ' + v + '), capacity ' + cc + ': ' + (w > cc ? 'too heavy, copy ' + leave + ' from above.' : 'leave it → ' + leave + ', take it → ' + dp[ii - 1][cc - w] + ' + ' + v + ' = ' + (dp[ii - 1][cc - w] + v) + '. Keep ' + dp[ii][cc] + '.'), [5, 6, 7, 8], panels(ii, cc, from))
          }
        }
        r.add('Row for item ' + ii + ' is filled.', 3, panels())
      }
      r.add('Best value: ' + dp[n][cap] + '. O(n × capacity) time; one row is enough memory if you loop c from high to low.', 9, panels(n, cap))
      return r.frames
    }
  })

  /* ---------- 2D DP on strings: longest common subsequence ---------- */
  V.register('lcs', {
    title: 'DP on two strings: longest common subsequence',
    code: [
      'def lcs(a, b):',
      '    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]',
      '    for i in range(1, len(a) + 1):',
      '        for j in range(1, len(b) + 1):',
      '            if a[i - 1] == b[j - 1]:',
      '                dp[i][j] = dp[i - 1][j - 1] + 1      # use the letter',
      '            else:',
      '                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])',
      '    return dp[-1][-1]'
    ],
    input: { label: 'Two words', value: 'GITHUB | GOTHAM', hint: 'Two words of up to 8 letters, split by a bar.' },
    run: function (input) {
      var p = String(input).split('|').map(function (s) { return s.trim().toUpperCase() })
      var A = p[0] || '', B = p[1] || ''
      if (!A || !B) throw new Error('Type two words split by a bar, like ABC | ACB.')
      if (A.length > 8 || B.length > 8) throw new Error('Keep each word to 8 letters.')
      var dp = [], r = new Rec()
      for (var i = 0; i <= A.length; i++) { dp.push([]); for (var j = 0; j <= B.length; j++) dp[i].push(i === 0 || j === 0 ? 0 : null) }
      var rowLabels = ['·'].concat(A.split('')), colLabels = ['·'].concat(B.split(''))
      function panels(ci, cj, from, path) {
        var st = {}
        ;(path || []).forEach(function (k) { st[k] = 'match' })
        if (ci !== undefined) { st[ci + ',' + cj] = 'active'; (from || []).forEach(function (f) { st[f] = 'focus' }) }
        return [{ type: 'grid', label: 'dp[i][j] = LCS length of the first i letters of ' + A + ' and the first j of ' + B, rows: dp, states: st, rowLabels: rowLabels, colLabels: colLabels, cellSize: 44 }]
      }
      r.add('Row 0 and column 0 are empty prefixes: length 0.', 1, panels())
      for (i = 1; i <= A.length; i++) {
        for (j = 1; j <= B.length; j++) {
          if (A[i - 1] === B[j - 1]) {
            dp[i][j] = dp[i - 1][j - 1] + 1
            r.add(A[i - 1] + ' = ' + B[j - 1] + ': take the diagonal + 1 = ' + dp[i][j] + '.', [4, 5], panels(i, j, [(i - 1) + ',' + (j - 1)]))
          } else {
            dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
            r.add(A[i - 1] + ' ≠ ' + B[j - 1] + ': best of up (' + dp[i - 1][j] + ') and left (' + dp[i][j - 1] + ') = ' + dp[i][j] + '.', [6, 7], panels(i, j, [(i - 1) + ',' + j, i + ',' + (j - 1)]))
          }
        }
      }
      var path = [], word = ''
      i = A.length; j = B.length
      while (i > 0 && j > 0) {
        if (A[i - 1] === B[j - 1]) { path.push(i + ',' + j); word = A[i - 1] + word; i--; j-- }
        else if (dp[i - 1][j] >= dp[i][j - 1]) i--
        else j--
      }
      r.add('Walk back from the corner, taking the diagonal on every match: the shared letters are "' + word + '". Length ' + dp[A.length][B.length] + '. O(n × m).', 8, panels(undefined, undefined, [], path))
      return r.frames
    }
  })

  /* ---------- Bit manipulation: XOR cancels pairs ---------- */
  V.register('bit-manipulation', {
    title: 'XOR: the number that appears once',
    code: [
      'def single(nums):',
      '    acc = 0',
      '    for x in nums:',
      '        acc ^= x        # x ^ x = 0 and x ^ 0 = x',
      '    return acc'
    ],
    input: { label: 'Numbers (all paired except one)', value: '4, 1, 2, 1, 2', hint: 'Whole numbers from 0 to 15.' },
    run: function (input) {
      var a = nums(input, 9)
      a.forEach(function (x) { if (x < 0 || x > 15) throw new Error('Use numbers from 0 to 15 so each fits in 4 bits.') })
      var r = new Rec(), acc = 0
      function bits(x) { return [(x >> 3) & 1, (x >> 2) & 1, (x >> 1) & 1, x & 1] }
      function panels(i) {
        var rows = a.map(bits).concat([bits(acc)]), st = {}, labels = a.map(String).concat(['acc'])
        if (i !== undefined) for (var b = 0; b < 4; b++) st[i + ',' + b] = 'active'
        for (var c = 0; c < 4; c++) st[a.length + ',' + c] = rows[a.length][c] ? 'focus' : 'done'
        return [
          { type: 'grid', label: 'Each row in binary (8 4 2 1); the last row is the running XOR', rows: rows, states: st, rowLabels: labels, colLabels: ['8', '4', '2', '1'], cellSize: 34 },
          { type: 'vars', items: [['acc', acc + ' (' + bits(acc).join('') + ')', 'focus']] }
        ]
      }
      r.add('XOR compares bits: 1 when they differ, 0 when they match. So any number XOR itself is 0, and the order does not matter.', 1, panels())
      a.forEach(function (x, i) { acc ^= x; r.add('acc ^= ' + x + ' → ' + acc + '.', [2, 3], panels(i)) })
      r.add('Every pair cancelled. What is left is the number that appears once: ' + acc + '. O(n) time, O(1) memory.', 4, panels())
      return r.frames
    }
  })

  /* ---------- Fenwick tree ---------- */
  V.register('fenwick', {
    title: 'Fenwick (binary indexed) tree: prefix sums with updates',
    code: [
      'def update(i, delta):          # i is 1-based',
      '    while i <= n:',
      '        tree[i] += delta',
      '        i += i & -i               # next node that covers i',
      '',
      'def query(i):                   # sum of a[1..i]',
      '    s = 0',
      '    while i > 0:',
      '        s += tree[i]',
      '        i -= i & -i               # drop the lowest set bit',
      '    return s'
    ],
    run: function () {
      var a = [5, 2, 9, -3, 5, 20, 10, -7], n = a.length, tree = [0], r = new Rec()
      for (var i = 1; i <= n; i++) tree.push(0)
      var labels = []
      for (var k = 1; k <= n; k++) labels.push('[' + (k - (k & -k) + 1) + '..' + k + ']')
      function panels(cur, rangeCls, s, label) {
        var st = {}, ranges = []
        if (cur !== undefined) { st[cur - 1] = 'active'; ranges.push({ key: 'cov', l: cur - (cur & -cur), r: cur - 1, cls: rangeCls || 'window', label: 'tree[' + cur + '] covers this' }) }
        return [
          { type: 'array', label: 'a[1..8]', values: a, indexLabels: a.map(function (_, j) { return String(j + 1) }), ranges: ranges },
          { type: 'array', id: 'tr', label: 'tree[1..8] and the range each one sums', values: tree.slice(1), states: st, indexLabels: labels },
          { type: 'vars', items: [[label || 'sum', s === undefined ? '-' : s, 'focus']] }
        ]
      }
      function update(i, d, show) {
        while (i <= n) { tree[i] += d; if (show) r.add('tree[' + i + '] += ' + d + ' → ' + tree[i] + '. Next: ' + i + ' + lowbit(' + i + ') = ' + (i + (i & -i)) + '.', [1, 2, 3], panels(i, 'best')); i += i & -i }
      }
      for (var j = 1; j <= n; j++) update(j, a[j - 1], false)
      r.add('tree[i] stores the sum of a block of a that ends at i. The block length is the lowest set bit of i (1, 2, 1, 4, 1, 2, 1, 8).', [], panels())
      var q = 7, s = 0, ii = q
      r.add('Query: sum of a[1..7].', 5, panels(undefined, undefined, 0))
      while (ii > 0) { s += tree[ii]; r.add('Add tree[' + ii + '] = ' + tree[ii] + ' → ' + s + '. Then drop the lowest bit: ' + ii + ' → ' + (ii - (ii & -ii)) + '.', [7, 8, 9], panels(ii, 'window', s)); ii -= ii & -ii }
      r.add('Sum of a[1..7] = ' + s + ' after reading only 3 cells (7 → 6 → 4).', 10, panels(undefined, undefined, s))
      a[2] += 4
      r.add('Update: a[3] += 4. Every block that contains position 3 must change.', 0, panels())
      update(3, 4, true)
      r.add('Both query and update touch about log₂(n) cells: O(log n) each. A segment tree does the same and also handles range minimum or maximum.', [], panels())
      return r.frames
    }
  })

  /* ---------- KMP prefix function ---------- */
  V.register('kmp', {
    title: 'KMP: the prefix table that lets a search never step back',
    code: [
      'def prefix_table(p):',
      '    lps = [0] * len(p)',
      '    k = 0                          # length of the current border',
      '    for i in range(1, len(p)):',
      '        while k and p[i] != p[k]:',
      '            k = lps[k - 1]         # fall back to a shorter border',
      '        if p[i] == p[k]:',
      '            k += 1',
      '        lps[i] = k',
      '    return lps'
    ],
    input: { label: 'Pattern', value: 'ababcabab', hint: 'Up to 12 letters.' },
    run: function (input) {
      var p = String(input).replace(/\s+/g, '')
      if (!p) throw new Error('Type a pattern.')
      if (p.length > 12) throw new Error('Use at most 12 letters.')
      var chars = p.split(''), lps = chars.map(function () { return null }), r = new Rec(), k = 0
      lps[0] = 0
      function panels(i, flag) {
        var st = {}, ranges = []
        if (i !== undefined) {
          st[i] = flag || 'active'
          if (k > 0) { ranges.push({ key: 'pre', l: 0, r: k - 1, cls: 'best', label: 'prefix' }); ranges.push({ key: 'suf', l: i - k, r: i - 1, cls: 'window', label: 'matching end' }) }
          st[k] = st[k] || 'focus'
        }
        var ptr = {}
        if (i !== undefined) { ptr.i = i; ptr.k = k }
        return [
          { type: 'array', values: chars, states: st, pointers: ptr, ranges: i !== undefined && k > 0 && i - k > k - 1 ? ranges : (k > 0 && i !== undefined ? [ranges[0]] : []) },
          { type: 'array', id: 'l', label: 'lps[i]: longest proper prefix of p[0..i] that is also its suffix', values: lps, indices: false }
        ]
      }
      r.add('lps tells the search how much of the pattern is still matched after a mismatch, so it never re-reads the text.', [1, 2], panels())
      for (var i = 1; i < chars.length; i++) {
        r.add('i = ' + i + ': compare p[i] = "' + chars[i] + '" with p[k] = "' + chars[k] + '".', 3, panels(i))
        while (k && chars[i] !== chars[k]) {
          var old = k
          k = lps[k - 1]
          r.add('Mismatch. Fall back from border ' + old + ' to lps[' + (old - 1) + '] = ' + k + '.', [4, 5], panels(i, 'warn'))
        }
        if (chars[i] === chars[k]) { k++; r.add('Match: the border grows to ' + k + '.', [6, 7], panels(i, 'match')) }
        lps[i] = k
        r.add('lps[' + i + '] = ' + k + '.', 8, panels(i))
      }
      r.add('Table done in O(m). Searching a text of length n with it costs O(n): the text pointer only moves forward.', 9, panels())
      return r.frames
    }
  })
})(typeof LearnViz !== 'undefined' ? LearnViz : globalThis.LearnViz)
