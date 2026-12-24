/* DSA animations, part 1: arrays, strings, searching, stacks and queues.
 * Every scene runs the real algorithm on its input and records a frame at each
 * step, so the animation always matches the code shown beside it.
 * Captions and code are original to Bhanu Beyond Learning.
 */
(function (V) {
  'use strict'
  var Rec = V.Rec

  function nums(str, max, opts) {
    opts = opts || {}
    var parts = String(str).split(/[\s,]+/).filter(Boolean)
    if (!parts.length) throw new Error('Type a few numbers separated by commas.')
    if (parts.length > (max || 12)) throw new Error('Use at most ' + (max || 12) + ' numbers so the picture fits.')
    return parts.map(function (p) {
      var n = Number(p)
      if (!isFinite(n) || Math.floor(n) !== n) throw new Error('"' + p + '" is not a whole number.')
      if (opts.min !== undefined && n < opts.min) throw new Error('Numbers must be at least ' + opts.min + '.')
      if (Math.abs(n) > 999) throw new Error('Keep numbers between -999 and 999.')
      return n
    })
  }
  function splitInput(str) {
    var parts = String(str).split('|')
    return parts.map(function (s) { return s.trim() })
  }

  /* ---------- Monotonic stack: days until a higher value ---------- */
  V.register('monotonic-stack', {
    title: 'Monotonic stack: days until a higher count',
    code: [
      'def days_until_higher(counts):',
      '    ans = [0] * len(counts)',
      '    stack = []  # days still waiting',
      '    for i, c in enumerate(counts):',
      '        while stack and counts[stack[-1]] < c:',
      '            j = stack.pop()',
      '            ans[j] = i - j  # day i answers day j',
      '        stack.append(i)',
      '    return ans'
    ],
    input: { label: 'Counts', value: '73, 74, 75, 71, 69, 72, 76, 73', hint: 'Up to 12 numbers.' },
    run: function (input) {
      var a = nums(input, 12), n = a.length, ans = a.map(function () { return 0 }), stack = [], r = new Rec()
      function panels(i, extra) {
        var st = {}
        stack.forEach(function (j) { st[j] = 'visited' })
        if (extra && extra.popped !== undefined) st[extra.popped] = 'focus'
        if (i !== null && i < n) st[i] = 'active'
        var ansSt = {}
        if (extra && extra.popped !== undefined) ansSt[extra.popped] = 'focus'
        return [
          { type: 'array', label: 'Counts by day', values: a, states: st, pointers: i !== null && i < n ? { i: i } : {} },
          { type: 'list', label: 'Stack of days still waiting (bottom → top)', items: stack.map(function (j) { return 'Day ' + j + ' · ' + a[j] }), keys: stack.slice(), states: extra && extra.top ? (function () { var s = {}; s[stack.length - 1] = 'warn'; return s })() : {} },
          { type: 'array', label: 'Answer: days to wait', values: ans, states: ansSt, indices: false }
        ]
      }
      r.add('Every day starts with answer 0. The stack is empty.', [1, 2], panels(null))
      for (var i = 0; i < n; i++) {
        r.add('Day ' + i + ' arrives with count ' + a[i] + '.', 3, panels(i))
        while (stack.length && a[stack[stack.length - 1]] < a[i]) {
          var j = stack.pop()
          ans[j] = i - j
          r.add(a[i] + ' is higher than ' + a[j] + ', so Day ' + j + ' stops waiting: ' + i + ' − ' + j + ' = ' + (i - j) + '.', [4, 5, 6], panels(i, { popped: j }))
        }
        if (stack.length) r.add('Top of the stack (' + a[stack[stack.length - 1]] + ') is not lower than ' + a[i] + ', so we stop popping.', 4, panels(i, { top: true }))
        stack.push(i)
        r.add('Push Day ' + i + '. The stack stays in decreasing order of count.', 7, panels(i))
      }
      r.add('Done. Days left on the stack never see a higher count, so they keep 0. Each day was pushed once and popped at most once: O(n).', 8, panels(null))
      return r.frames
    }
  })

  /* ---------- Monotonic deque: sliding window maximum ---------- */
  V.register('monotonic-deque', {
    title: 'Monotonic deque: maximum of every window',
    code: [
      'def window_max(nums, k):',
      '    dq, out = deque(), []  # dq holds indexes, values decreasing',
      '    for i, x in enumerate(nums):',
      '        while dq and nums[dq[-1]] <= x:',
      '            dq.pop()             # smaller values can never win',
      '        dq.append(i)',
      '        if dq[0] <= i - k:',
      '            dq.popleft()         # front slid out of the window',
      '        if i >= k - 1:',
      '            out.append(nums[dq[0]])',
      '    return out'
    ],
    input: { label: 'Numbers | k', value: '1, 3, -1, -3, 5, 3, 6, 7 | 3', hint: 'Numbers, then a bar, then the window size.' },
    run: function (input) {
      var p = splitInput(input), a = nums(p[0], 12), k = p[1] ? nums(p[1], 1, { min: 1 })[0] : 3
      if (k > a.length) throw new Error('k must not be bigger than the number of values.')
      var dq = [], out = [], r = new Rec()
      function panels(i, flag) {
        var st = {}
        dq.forEach(function (j) { st[j] = 'visited' })
        if (flag && flag.drop !== undefined) st[flag.drop] = 'warn'
        if (i !== null) st[i] = 'active'
        var ranges = i !== null ? [{ l: Math.max(0, i - k + 1), r: i, cls: 'window', label: 'window' }] : []
        return [
          { type: 'array', values: a, states: st, pointers: i !== null ? { i: i } : {}, ranges: ranges },
          { type: 'list', label: 'Deque of indexes (front → back), values decreasing', items: dq.map(function (j) { return j + ' · ' + a[j] }), keys: dq.slice(), states: dq.length ? { 0: 'focus' } : {} },
          { type: 'list', label: 'Window maximums', items: out.slice(), empty: 'none yet' }
        ]
      }
      r.add('Window size k = ' + k + '. The deque keeps only indexes that could still be a maximum.', 1, panels(null))
      for (var i = 0; i < a.length; i++) {
        r.add('Look at index ' + i + ' (value ' + a[i] + ').', 2, panels(i))
        while (dq.length && a[dq[dq.length - 1]] <= a[i]) {
          var d = dq[dq.length - 1]
          r.add(a[d] + ' ≤ ' + a[i] + ': index ' + d + ' can never be a maximum again, drop it from the back.', [3, 4], panels(i, { drop: d }))
          dq.pop()
        }
        dq.push(i)
        r.add('Add index ' + i + ' at the back.', 5, panels(i))
        if (dq[0] <= i - k) {
          var f = dq[0]
          r.add('Index ' + f + ' is outside the window now, drop it from the front.', [6, 7], panels(i, { drop: f }))
          dq.shift()
        }
        if (i >= k - 1) {
          out.push(a[dq[0]])
          r.add('The front holds the window maximum: ' + a[dq[0]] + '.', [8, 9], panels(i))
        }
      }
      r.add('Done: ' + out.join(', ') + '. Each index enters and leaves the deque once, so this is O(n).', 10, panels(null))
      return r.frames
    }
  })

  /* ---------- Two pointers: trapping rain water ---------- */
  V.register('two-pointers', {
    title: 'Two pointers from both ends: trapping rain water',
    code: [
      'def trap(h):',
      '    l, r = 0, len(h) - 1',
      '    left_max = right_max = water = 0',
      '    while l < r:',
      '        if h[l] < h[r]:              # left wall is the limit',
      '            left_max = max(left_max, h[l])',
      '            water += left_max - h[l]',
      '            l += 1',
      '        else:                        # right wall is the limit',
      '            right_max = max(right_max, h[r])',
      '            water += right_max - h[r]',
      '            r -= 1',
      '    return water'
    ],
    input: { label: 'Wall heights', value: '0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1', hint: 'Up to 12 heights from 0 to 6.' },
    run: function (input) {
      var h = nums(input, 12, { min: 0 })
      if (Math.max.apply(null, h) > 6) throw new Error('Keep heights at 6 or less so the picture fits.')
      var n = h.length, top = Math.max.apply(null, h.concat([1])), wat = h.map(function () { return 0 }), r = new Rec()
      var l = 0, rr = n - 1, lm = 0, rm = 0, water = 0
      function picture(cur) {
        var rows = [], st = {}
        for (var y = top; y >= 1; y--) {
          var row = []
          for (var x = 0; x < n; x++) {
            row.push('')
            var rIdx = top - y
            if (h[x] >= y) st[rIdx + ',' + x] = x === cur ? 'active' : 'solid'
            else if (h[x] + wat[x] >= y) st[rIdx + ',' + x] = 'water'
          }
          rows.push(row)
        }
        return { type: 'grid', label: 'Walls (dark) and trapped water (blue)', rows: rows, states: st, cellSize: 34 }
      }
      function panels(cur) {
        var ptr = {}
        if (l <= rr) { ptr.l = l; ptr.r = rr }
        return [
          picture(cur),
          { type: 'array', values: h, pointers: ptr, states: cur !== undefined ? (function () { var s = {}; s[cur] = 'active'; return s })() : {} },
          { type: 'vars', items: [['left_max', lm], ['right_max', rm], ['water', water, 'focus']] }
        ]
      }
      r.add('Start with a pointer at each end. Water above a column depends on the shorter of the tallest walls on its two sides.', [1, 2], panels())
      while (l < rr) {
        if (h[l] < h[rr]) {
          lm = Math.max(lm, h[l])
          var add = lm - h[l]
          wat[l] = add
          water += add
          r.add('h[l] = ' + h[l] + ' < h[r] = ' + h[rr] + ', so the left side is the limit. left_max = ' + lm + ', column ' + l + ' holds ' + add + '.', [4, 5, 6], panels(l))
          l++
        } else {
          rm = Math.max(rm, h[rr])
          var add2 = rm - h[rr]
          wat[rr] = add2
          water += add2
          r.add('h[r] = ' + h[rr] + ' ≤ h[l] = ' + h[l] + ', so the right side is the limit. right_max = ' + rm + ', column ' + rr + ' holds ' + add2 + '.', [8, 9, 10], panels(rr))
          rr--
        }
      }
      r.add('The pointers met. Total water: ' + water + '. One pass, O(n) time and O(1) space.', 12, panels())
      return r.frames
    }
  })

  /* ---------- Sliding window: longest substring with no repeats ---------- */
  V.register('sliding-window', {
    title: 'Variable sliding window: longest run with no repeated letter',
    code: [
      'def longest_unique(s):',
      '    last = {}                  # letter -> last index seen',
      '    left = best = 0',
      '    for right, ch in enumerate(s):',
      '        if ch in last and last[ch] >= left:',
      '            left = last[ch] + 1    # jump past the repeat',
      '        last[ch] = right',
      '        best = max(best, right - left + 1)',
      '    return best'
    ],
    input: { label: 'Text', value: 'abcabcbb', hint: 'Up to 14 letters.' },
    run: function (input) {
      var s = String(input).replace(/\s+/g, '')
      if (!s) throw new Error('Type a few letters.')
      if (s.length > 14) throw new Error('Use at most 14 letters.')
      var chars = s.split(''), last = {}, left = 0, best = 0, bestRange = null, r = new Rec()
      function panels(right, warn) {
        var st = {}
        if (warn !== undefined) st[warn] = 'warn'
        if (right !== undefined) st[right] = 'active'
        var ranges = []
        if (bestRange) ranges.push({ key: 'best', l: bestRange[0], r: bestRange[1], cls: 'best' })
        if (right !== undefined) ranges.push({ key: 'win', l: left, r: right, cls: 'window', label: 'window' })
        var ptr = right !== undefined ? { left: left, right: right } : {}
        return [
          { type: 'array', values: chars, states: st, ranges: ranges, pointers: ptr },
          { type: 'list', label: 'Last index of each letter', items: Object.keys(last).map(function (c) { return c + ': ' + last[c] }), keys: Object.keys(last), empty: 'empty' },
          { type: 'vars', items: [['left', left], ['best', best, 'focus']] }
        ]
      }
      r.add('The window [left, right] never holds a repeated letter. Grow it on the right, shrink it from the left only when needed.', [1, 2], panels())
      for (var right = 0; right < chars.length; right++) {
        var ch = chars[right]
        r.add('right = ' + right + ' brings in "' + ch + '".', 3, panels(right))
        if (last[ch] !== undefined && last[ch] >= left) {
          var prev = last[ch]
          r.add('"' + ch + '" is already in the window at index ' + prev + '. Move left to ' + (prev + 1) + '.', 4, panels(right, prev))
          left = prev + 1
          r.add('The window is valid again.', 5, panels(right))
        }
        last[ch] = right
        if (right - left + 1 > best) { best = right - left + 1; bestRange = [left, right] }
        r.add('Window length ' + (right - left + 1) + '. Best so far: ' + best + '.', [6, 7], panels(right))
      }
      r.add('Longest run with no repeat: ' + best + ' ("' + chars.slice(bestRange[0], bestRange[1] + 1).join('') + '"). Each pointer only moves forward: O(n).', 8, panels())
      return r.frames
    }
  })

  /* ---------- Prefix sums + hash map: count subarrays with sum k ---------- */
  V.register('prefix-sums', {
    title: 'Prefix sums with a hash map: count subarrays that sum to k',
    code: [
      'def count_subarrays(nums, k):',
      '    seen = {0: 1}            # prefix sum -> times seen',
      '    total = count = 0',
      '    for x in nums:',
      '        total += x',
      '        count += seen.get(total - k, 0)',
      '        seen[total] = seen.get(total, 0) + 1',
      '    return count'
    ],
    input: { label: 'Numbers | k', value: '1, 2, 1, -1, 2, 1, 0 | 3', hint: 'Negative numbers are fine, which is why a sliding window would fail here.' },
    run: function (input) {
      var p = splitInput(input), a = nums(p[0], 10), k = p[1] !== undefined && p[1] !== '' ? nums(p[1], 1)[0] : 3
      var pre = [0], seen = { 0: 1 }, total = 0, count = 0, r = new Rec(), shown = a.map(function () { return null })
      function panels(i, ranges) {
        var st = {}
        if (i !== undefined) st[i] = 'active'
        return [
          { type: 'array', label: 'nums', values: a, states: st, pointers: i !== undefined ? { i: i } : {}, ranges: ranges || [] },
          { type: 'array', label: 'Running total after each index', values: shown, indices: false },
          { type: 'list', label: 'seen: total → how many times', items: Object.keys(seen).map(function (s) { return s + ' → ' + seen[s] }), keys: Object.keys(seen) },
          { type: 'vars', items: [['total', total], ['need = total − k', total - k], ['count', count, 'focus']] }
        ]
      }
      r.add('A subarray from j+1 to i sums to k exactly when total(i) − total(j) = k. So at each i we ask: how many earlier totals equal total − k?', [1, 2], panels())
      for (var i = 0; i < a.length; i++) {
        total += a[i]
        pre.push(total)
        shown[i] = total
        r.add('Add ' + a[i] + ': total = ' + total + '. We need an earlier total of ' + total + ' − ' + k + ' = ' + (total - k) + '.', [3, 4], panels(i))
        var hits = seen[total - k] || 0
        if (hits) {
          var ranges = []
          for (var j = 0; j <= i; j++) if (pre[j] === total - k) ranges.push({ key: 'm' + j, l: j, r: i, cls: 'match' })
          count += hits
          r.add('Found ' + hits + ' earlier total(s) equal to ' + (total - k) + '. Each one starts a subarray ending here that sums to ' + k + '. count = ' + count + '.', 5, panels(i, ranges))
        } else {
          r.add('No earlier total equals ' + (total - k) + ', so no subarray ends here with sum ' + k + '.', 5, panels(i))
        }
        seen[total] = (seen[total] || 0) + 1
        r.add('Record total ' + total + ' for later indexes.', 6, panels(i))
      }
      r.add('Answer: ' + count + ' subarrays. One pass and one hash map: O(n) time and space.', 7, panels())
      return r.frames
    }
  })

  /* ---------- Hashing: two sum (beginner) ---------- */
  V.register('two-sum', {
    title: 'Hash map: find two numbers that add up to a target',
    code: [
      'def two_sum(nums, target):',
      '    where = {}                 # value -> index',
      '    for i, x in enumerate(nums):',
      '        if target - x in where:',
      '            return [where[target - x], i]',
      '        where[x] = i',
      '    return []'
    ],
    input: { label: 'Numbers | target', value: '8, 3, 11, 5, 7, 2 | 9', hint: 'Numbers, a bar, then the target.' },
    run: function (input) {
      var p = splitInput(input), a = nums(p[0], 12), t = p[1] ? nums(p[1], 1)[0] : 9, where = {}, r = new Rec()
      function panels(i, hit) {
        var st = {}
        if (i !== undefined) st[i] = 'active'
        if (hit !== undefined) { st[hit] = 'match'; st[i] = 'match' }
        return [
          { type: 'array', values: a, states: st, pointers: i !== undefined ? { i: i } : {} },
          { type: 'list', label: 'Seen so far: value → index', items: Object.keys(where).map(function (v) { return v + ' → ' + where[v] }), keys: Object.keys(where) },
          { type: 'vars', items: i !== undefined ? [['x', a[i]], ['need', t - a[i], 'focus']] : [['target', t]] }
        ]
      }
      r.add('Instead of checking every pair (O(n²)), remember each value we pass in a hash map.', 1, panels())
      for (var i = 0; i < a.length; i++) {
        r.add('x = ' + a[i] + '. Its partner would be ' + t + ' − ' + a[i] + ' = ' + (t - a[i]) + '.', [2, 3], panels(i))
        if (where[t - a[i]] !== undefined) {
          r.add('Found it: ' + (t - a[i]) + ' was at index ' + where[t - a[i]] + '. Answer [' + where[t - a[i]] + ', ' + i + '].', 4, panels(i, where[t - a[i]]))
          return r.frames
        }
        where[a[i]] = i
        r.add('Not seen yet. Remember ' + a[i] + ' → ' + i + '.', 5, panels(i))
      }
      r.add('No pair adds up to ' + t + '.', 6, panels())
      return r.frames
    }
  })

  /* ---------- Hashing: longest consecutive run ---------- */
  V.register('hashing', {
    title: 'Hash set: longest run of consecutive numbers',
    code: [
      'def longest_run(nums):',
      '    s = set(nums)',
      '    best = 0',
      '    for x in s:',
      '        if x - 1 not in s:        # x starts a run',
      '            y = x',
      '            while y + 1 in s:',
      '                y += 1',
      '            best = max(best, y - x + 1)',
      '    return best'
    ],
    input: { label: 'Numbers', value: '100, 4, 200, 1, 3, 2, 101', hint: 'Up to 12 numbers, any order.' },
    run: function (input) {
      var a = nums(input, 12), order = [], set = {}, r = new Rec(), best = 0
      a.forEach(function (x) { if (!set[x]) { set[x] = true; order.push(x) } })
      function panels(x, run, skip) {
        var st = {}
        order.forEach(function (v, i) {
          if (run && run.indexOf(v) !== -1) st[i] = 'match'
          if (v === x) st[i] = skip ? 'dim' : 'active'
        })
        return [
          { type: 'array', label: 'The set (order does not matter)', values: order, states: st, indices: false },
          { type: 'vars', items: [['current run', run ? run.join(' → ') : '-'], ['best', best, 'focus']] }
        ]
      }
      r.add('Put every number in a set so "is y in it?" takes O(1).', [1, 2], panels())
      order.forEach(function (x) {
        if (set[x - 1]) { r.add(x - 1 + ' is in the set, so ' + x + ' is not the start of a run. Skip it.', 4, panels(x, null, true)); return }
        var y = x, run = [x]
        r.add(x - 1 + ' is missing, so ' + x + ' starts a run.', [4, 5], panels(x, run))
        while (set[y + 1]) { y++; run.push(y); r.add(y + ' is in the set: the run grows to ' + run.length + '.', [6, 7], panels(x, run)) }
        best = Math.max(best, run.length)
        r.add('Run from ' + x + ' to ' + y + ' has length ' + run.length + '. best = ' + best + '.', 8, panels(x, run))
      })
      r.add('Answer: ' + best + '. Each number is walked over at most twice, so O(n) even though there is a loop inside a loop.', 9, panels())
      return r.frames
    }
  })

  /* ---------- Binary search: lower bound (beginner) ---------- */
  V.register('binary-search', {
    title: 'Binary search: first position with a value of at least the target',
    code: [
      'def lower_bound(a, target):',
      '    lo, hi = 0, len(a)          # the answer is in [lo, hi]',
      '    while lo < hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] < target:',
      '            lo = mid + 1        # answer is to the right',
      '        else:',
      '            hi = mid            # mid might be the answer',
      '    return lo'
    ],
    input: { label: 'Sorted numbers | target', value: '1, 3, 3, 5, 8, 9, 12, 15, 20 | 6', hint: 'Numbers must be sorted, smallest first.' },
    run: function (input) {
      var p = splitInput(input), a = nums(p[0], 12), t = p[1] ? nums(p[1], 1)[0] : 6, r = new Rec()
      for (var q = 1; q < a.length; q++) if (a[q] < a[q - 1]) throw new Error('Sort the numbers first.')
      var lo = 0, hi = a.length, mid
      function panels(m) {
        var st = {}
        a.forEach(function (_, i) { if (i < lo || i >= hi) st[i] = 'dim' })
        if (m !== undefined) st[m] = 'active'
        var ptr = { lo: lo, hi: hi }
        if (m !== undefined) ptr.mid = m
        return [
          { type: 'array', values: a, states: st, pointers: ptr, ranges: lo < hi ? [{ l: lo, r: hi - 1, cls: 'window', label: 'still possible' }] : [] },
          { type: 'vars', items: [['target', t], ['lo', lo], ['hi', hi]] }
        ]
      }
      r.add('Keep a range [lo, hi] that surely contains the answer. hi = ' + a.length + ' means "past the end", the answer when every value is smaller.', 1, panels())
      while (lo < hi) {
        mid = Math.floor((lo + hi) / 2)
        r.add('mid = (' + lo + ' + ' + hi + ') // 2 = ' + mid + ', a[mid] = ' + a[mid] + '.', [2, 3], panels(mid))
        if (a[mid] < t) { lo = mid + 1; r.add(a[mid] + ' < ' + t + ': mid and everything left of it are too small. lo = ' + lo + '.', [4, 5], panels()) }
        else { hi = mid; r.add(a[mid] + ' ≥ ' + t + ': mid could be the answer, so keep it. hi = ' + hi + '.', [6, 7], panels()) }
      }
      r.add('lo = hi = ' + lo + '. ' + (lo < a.length ? 'a[' + lo + '] = ' + a[lo] + ' is the first value ≥ ' + t + '.' : 'Every value is smaller than ' + t + '.') + ' Each step halves the range: O(log n).', 8, panels())
      return r.frames
    }
  })

  /* ---------- Binary search on the answer ---------- */
  V.register('binary-search-answer', {
    title: 'Binary search on the answer: slowest eating speed that still finishes',
    code: [
      'def min_speed(piles, h):',
      '    lo, hi = 1, max(piles)',
      '    while lo < hi:',
      '        mid = (lo + hi) // 2',
      '        hours = sum(ceil(p / mid) for p in piles)',
      '        if hours <= h:',
      '            hi = mid        # fast enough: try slower',
      '        else:',
      '            lo = mid + 1    # too slow: go faster',
      '    return lo'
    ],
    input: { label: 'Piles | hours', value: '3, 6, 7, 11 | 8', hint: 'Pile sizes up to 14, then the hours allowed.' },
    run: function (input) {
      var p = splitInput(input), piles = nums(p[0], 8, { min: 1 }), h = p[1] ? nums(p[1], 1, { min: 1 })[0] : 8
      var mx = Math.max.apply(null, piles)
      if (mx > 14) throw new Error('Keep pile sizes at 14 or less so every speed fits on screen.')
      if (h < piles.length) throw new Error('Hours must be at least the number of piles.')
      var speeds = [], r = new Rec()
      for (var s = 1; s <= mx; s++) speeds.push(s)
      var lo = 1, hi = mx
      function hoursAt(v) { return piles.reduce(function (t, x) { return t + Math.ceil(x / v) }, 0) }
      function panels(mid, hrs) {
        var st = {}
        speeds.forEach(function (v, i) { if (v < lo || v > hi) st[i] = 'dim' })
        if (mid !== undefined) st[mid - 1] = hrs <= h ? 'match' : 'warn'
        var ptr = { lo: lo - 1, hi: hi - 1 }
        if (mid !== undefined) ptr.mid = mid - 1
        var out = [{ type: 'array', label: 'Possible speeds (bananas per hour)', values: speeds, states: st, pointers: ptr, indices: false }]
        if (mid !== undefined) out.push({ type: 'list', label: 'Hours per pile at speed ' + mid, items: piles.map(function (x) { return x + '/' + mid + ' → ' + Math.ceil(x / mid) + 'h' }) })
        out.push({ type: 'vars', items: [['hours allowed', h]].concat(mid !== undefined ? [['hours needed', hrs, hrs <= h ? 'match' : 'warn']] : []) })
        return out
      }
      r.add('We are not searching the piles. We search the answer itself: any speed from 1 to ' + mx + '. If a speed works, every faster speed works too, so the answers are sorted: no, no, ..., yes, yes.', 1, panels())
      while (lo < hi) {
        var mid = Math.floor((lo + hi) / 2), hrs = hoursAt(mid)
        r.add('Try speed ' + mid + ': it needs ' + hrs + ' hours.', [3, 4], panels(mid, hrs))
        if (hrs <= h) { hi = mid; r.add(hrs + ' ≤ ' + h + ': speed ' + mid + ' works. Look for a slower one: hi = ' + hi + '.', [5, 6], panels()) }
        else { lo = mid + 1; r.add(hrs + ' > ' + h + ': too slow. lo = ' + lo + '.', [7, 8], panels()) }
      }
      r.add('Slowest speed that finishes in ' + h + ' hours: ' + lo + '. Cost: O(n log m), where m is the largest pile.', 9, panels())
      return r.frames
    }
  })

  /* ---------- Intervals: merge overlapping ---------- */
  V.register('intervals', {
    title: 'Sort, then sweep: merge overlapping intervals',
    code: [
      'def merge(intervals):',
      '    intervals.sort()',
      '    out = [intervals[0]]',
      '    for s, e in intervals[1:]:',
      '        if s <= out[-1][1]:          # overlaps the last one',
      '            out[-1][1] = max(out[-1][1], e)',
      '        else:',
      '            out.append([s, e])',
      '    return out'
    ],
    run: function () {
      var raw = [[8, 10], [1, 3], [15, 18], [2, 6], [9, 12], [17, 19]], r = new Rec()
      var sorted = raw.slice().sort(function (x, y) { return x[0] - y[0] || x[1] - y[1] }), out = []
      function items(list, cur, row0, cls) {
        return list.map(function (iv, i) { return { key: (row0 ? 'o' : 'i') + i, s: iv[0], e: iv[1], row: row0 + i, cls: cur === i ? 'active' : cls } })
      }
      function panels(list, cur, outCur) {
        return [
          { type: 'intervals', label: 'Input', min: 0, max: 20, tickEvery: 2, items: items(list, cur, 0, '') },
          { type: 'intervals', id: 'out', label: 'Merged so far', min: 0, max: 20, tickEvery: 2, items: out.map(function (iv, i) { return { key: 'o' + i, s: iv[0], e: iv[1], row: 0, cls: i === outCur ? 'focus' : 'done' } }) }
        ]
      }
      r.add('Overlaps are hard to spot in any order.', 0, panels(raw))
      r.add('Sort by start. Now any interval can only overlap the one merged just before it.', 1, panels(sorted))
      out.push(sorted[0].slice())
      r.add('Start the output with the first interval.', 2, panels(sorted, 0, 0))
      for (var i = 1; i < sorted.length; i++) {
        var s = sorted[i][0], e = sorted[i][1], last = out[out.length - 1]
        if (s <= last[1]) {
          last[1] = Math.max(last[1], e)
          r.add('[' + s + ', ' + e + '] starts at ' + s + ' ≤ ' + last[1] + ', the end of the last merged one. Stretch it to end at ' + last[1] + '.', [4, 5], panels(sorted, i, out.length - 1))
        } else {
          out.push([s, e])
          r.add('[' + s + ', ' + e + '] starts after the last merged one ends. Start a new interval.', [6, 7], panels(sorted, i, out.length - 1))
        }
      }
      r.add('Merged: ' + out.map(function (x) { return '[' + x.join(', ') + ']' }).join(' ') + '. Sorting costs O(n log n); the sweep is O(n).', 8, panels(sorted))
      return r.frames
    }
  })

  /* ---------- Cyclic sort: first missing positive ---------- */
  V.register('cyclic-sort', {
    title: 'Cyclic sort: put each value in its home, then find the gap',
    code: [
      'def first_missing_positive(a):',
      '    n = len(a)',
      '    for i in range(n):',
      '        while 1 <= a[i] <= n and a[a[i] - 1] != a[i]:',
      '            j = a[i] - 1',
      '            a[i], a[j] = a[j], a[i]   # send a[i] home',
      '    for i in range(n):',
      '        if a[i] != i + 1:',
      '            return i + 1',
      '    return n + 1'
    ],
    input: { label: 'Numbers', value: '3, 4, -1, 1, 6, 2', hint: 'Up to 10 numbers. Value v belongs at index v − 1.' },
    run: function (input) {
      var a = nums(input, 10), n = a.length, r = new Rec(), homes = a.map(function (_, i) { return 'home of ' + (i + 1) })
      function panels(i, j, flag) {
        var st = {}
        a.forEach(function (v, k) { if (v === k + 1) st[k] = 'done' })
        if (i !== undefined) st[i] = flag || 'active'
        if (j !== undefined) st[j] = 'focus'
        var ptr = {}
        if (i !== undefined) ptr.i = i
        if (j !== undefined && j !== i) ptr.j = j
        return [{ type: 'array', values: a, states: st, pointers: ptr, indexLabels: homes }]
      }
      r.add('The answer is between 1 and n + 1 = ' + (n + 1) + '. Value v has a home at index v − 1. Values outside 1..n can be ignored.', 1, panels())
      for (var i = 0; i < n; i++) {
        r.add('i = ' + i + ', a[i] = ' + a[i] + '.', 2, panels(i))
        while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] !== a[i]) {
          var j = a[i] - 1
          r.add(a[i] + ' belongs at index ' + j + '. Swap it there.', [3, 4], panels(i, j))
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp
          r.add('Swapped. ' + a[j] + ' is home. Check the new a[i] = ' + a[i] + '.', 5, panels(i, j))
        }
        if (!(a[i] >= 1 && a[i] <= n)) r.add(a[i] + ' is outside 1..' + n + ', leave it.', 3, panels(i, undefined, 'dim'))
        else if (a[i] !== i + 1) r.add('Its home already holds ' + a[i] + ' (a duplicate), leave it.', 3, panels(i, undefined, 'dim'))
      }
      for (var k = 0; k < n; k++) {
        if (a[k] !== k + 1) { r.add('Index ' + k + ' should hold ' + (k + 1) + ' but holds ' + a[k] + '. First missing positive: ' + (k + 1) + '.', [6, 7, 8], panels(k, undefined, 'warn')); return r.frames }
      }
      r.add('Every home is filled, so the answer is n + 1 = ' + (n + 1) + '.', 9, panels())
      return r.frames
    }
  })

  /* ---------- Stack: valid brackets (beginner) ---------- */
  V.register('valid-parentheses', {
    title: 'Stack: are the brackets balanced?',
    code: [
      'def balanced(s):',
      '    pairs = {")": "(", "]": "[", "}": "{"}',
      '    stack = []',
      '    for ch in s:',
      '        if ch in "([{":',
      '            stack.append(ch)',
      '        elif not stack or stack.pop() != pairs[ch]:',
      '            return False',
      '    return not stack'
    ],
    input: { label: 'Brackets', value: '{[()()]}(]', hint: 'Only ( ) [ ] { }, up to 14.' },
    run: function (input) {
      var s = String(input).replace(/\s+/g, '')
      if (!s || /[^()[\]{}]/.test(s)) throw new Error('Use only brackets: ( ) [ ] { }')
      if (s.length > 14) throw new Error('Use at most 14 brackets.')
      var chars = s.split(''), stack = [], pairs = { ')': '(', ']': '[', '}': '{' }, r = new Rec()
      function panels(i, flag) {
        var st = {}
        for (var k = 0; k < (i || 0); k++) st[k] = 'done'
        if (i !== undefined) st[i] = flag || 'active'
        return [
          { type: 'array', values: chars, states: st, pointers: i !== undefined ? { i: i } : {} },
          { type: 'list', label: 'Stack of open brackets (bottom → top)', items: stack.slice() }
        ]
      }
      r.add('Each closing bracket must match the most recent unmatched opening one. "Most recent" means a stack.', 2, panels())
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i]
        if ('([{'.indexOf(ch) !== -1) { stack.push(ch); r.add('"' + ch + '" opens: push it.', [4, 5], panels(i)); continue }
        if (!stack.length) { r.add('"' + ch + '" closes, but nothing is open. Not balanced.', [6, 7], panels(i, 'warn')); return r.frames }
        var top = stack[stack.length - 1]
        if (top !== pairs[ch]) { r.add('"' + ch + '" needs "' + pairs[ch] + '" but the top is "' + top + '". Not balanced.', [6, 7], panels(i, 'warn')); return r.frames }
        stack.pop()
        r.add('"' + ch + '" matches the top "' + top + '": pop it.', 6, panels(i, 'match'))
      }
      r.add(stack.length ? 'The string ended with brackets still open. Not balanced.' : 'Every bracket was matched and the stack is empty. Balanced.', 8, panels())
      return r.frames
    }
  })

  /* ---------- Greedy: fewest jumps ---------- */
  V.register('greedy', {
    title: 'Greedy: fewest jumps to reach the end',
    code: [
      'def min_jumps(nums):',
      '    jumps = end = far = 0',
      '    for i in range(len(nums) - 1):',
      '        far = max(far, i + nums[i])   # farthest reachable',
      '        if i == end:                  # this jump is used up',
      '            jumps += 1',
      '            end = far',
      '    return jumps'
    ],
    input: { label: 'Jump lengths', value: '2, 3, 1, 1, 4, 2, 1, 1, 3, 1', hint: 'Up to 12 numbers, at least 1 each, so the end is reachable.' },
    run: function (input) {
      var a = nums(input, 12, { min: 1 }), r = new Rec(), jumps = 0, end = 0, far = 0, start = 0
      function panels(i) {
        var st = {}
        if (i !== undefined) st[i] = 'active'
        var ranges = [{ key: 'lvl', l: start, r: Math.min(end, a.length - 1), cls: 'window', label: 'reachable with ' + jumps + ' jump' + (jumps === 1 ? '' : 's') }]
        if (far > end) ranges.push({ key: 'next', l: Math.min(end + 1, a.length - 1), r: Math.min(far, a.length - 1), cls: 'best' })
        var ptr = {}
        if (i !== undefined) ptr.i = i
        ptr.end = Math.min(end, a.length - 1)
        return [
          { type: 'array', values: a, states: st, pointers: ptr, ranges: ranges },
          { type: 'vars', items: [['jumps', jumps, 'focus'], ['end', end], ['far', far]] }
        ]
      }
      r.add('Think of it as BFS by levels. Indexes reachable with the same number of jumps form a block. From the whole block, the next block reaches as far as any index in it can jump.', 1, panels())
      for (var i = 0; i < a.length - 1; i++) {
        far = Math.max(far, i + a[i])
        r.add('From index ' + i + ' we can reach ' + (i + a[i]) + '. far = ' + far + '.', [2, 3], panels(i))
        if (i === end) {
          jumps++
          start = end + 1
          end = far
          r.add('We reached the edge of the current block, so one more jump is needed. jumps = ' + jumps + ', new edge = ' + end + '.', [4, 5, 6], panels(i))
          if (end >= a.length - 1) break
        }
      }
      r.add('Fewest jumps: ' + jumps + '. We never tried paths; we only tracked how far each jump count reaches. O(n).', 7, panels())
      return r.frames
    }
  })
})(typeof LearnViz !== 'undefined' ? LearnViz : globalThis.LearnViz)
