---
title: The memory hierarchy
summary: Fast memory is small and expensive; big memory is slow and cheap. So a computer stacks them: registers, then several levels of cache, then RAM, then SSD. Code that reuses nearby data stays in the fast layers and can run many times faster.
---

## The problem

A modern CPU core can do several operations per nanosecond. Fetching one value from main memory (RAM) takes on the order of **100 nanoseconds**. If the CPU had to wait for RAM every time, it would sit idle almost all the time.

**The fix:** keep copies of recently used data in small, very fast memories close to the core. These are **caches**.

---

## The layers

```bars
{"title":"How long one access takes (rough, order of magnitude)","steps":[
 {"text":"Registers and L1 cache: inside the core, about a nanosecond or less. Tiny: tens of kilobytes of L1 per core.","label":"Relative time to read data (log scale, not exact)","labelWidth":170,"items":[{"label":"Register","value":0.04,"text":"< 1 ns","cls":"focus"},{"label":"L1 cache","value":0.08,"text":"~1 ns"},{"label":"L2 cache","value":0.16,"text":"~4 ns"},{"label":"L3 cache","value":0.28,"text":"~10-40 ns"},{"label":"RAM","value":0.42,"text":"~100 ns"},{"label":"NVMe SSD","value":0.7,"text":"~10-100 µs"},{"label":"Network, other side of the world","value":1,"text":"~150 ms"}]},
 {"text":"Each step down is roughly 3 to 1,000 times slower, but much bigger and cheaper per byte. A cache miss to RAM costs about as much time as a hundred simple instructions.","label":"Relative time to read data (log scale, not exact)","labelWidth":170,"items":[{"label":"Register","value":0.04,"text":"< 1 ns"},{"label":"L1 cache","value":0.08,"text":"~1 ns"},{"label":"L2 cache","value":0.16,"text":"~4 ns"},{"label":"L3 cache","value":0.28,"text":"~10-40 ns"},{"label":"RAM","value":0.42,"text":"~100 ns","cls":"warn"},{"label":"NVMe SSD","value":0.7,"text":"~10-100 µs"},{"label":"Network, other side of the world","value":1,"text":"~150 ms"}]}]}
```

These are rough, widely quoted figures; exact numbers vary by chip. The shape is what matters: each level is a big jump.

---

## Why caches work: locality

Programs tend to:

- **reuse** data they just used (**temporal locality**), like a loop counter;
- use data **next to** what they just used (**spatial locality**), like the next element of an array.

Caches move data in blocks called **cache lines**, usually 64 bytes. Read one integer from an array and the next fifteen arrive for free.

```flow
{"title":"Reading an array in order","w":720,"h":200,"nodes":[
 {"id":"cpu","label":"CPU core","x":80,"y":100,"w":110},
 {"id":"l1","label":"L1 cache","x":260,"y":100,"w":120},
 {"id":"l3","label":"L2 / L3","x":440,"y":100,"w":120},
 {"id":"ram","label":"RAM","x":630,"y":100,"w":120}],
 "edges":[["cpu","l1"],["l1","l3"],["l3","ram"]],
 "steps":[
 {"text":"The core asks for a[0]. It is in no cache: a miss all the way to RAM, about 100 ns.","warn":["ram"],"edges":["cpu-l1","l1-l3","l3-ram"]},
 {"text":"RAM sends the whole 64-byte line: a[0] to a[15] land in the caches.","on":["l1","l3"]},
 {"text":"a[1] to a[15] are now L1 hits, about 1 ns each. The hardware also notices the pattern and prefetches the next lines early.","on":["l1"],"edges":["cpu-l1"]}]}
```

---

## Same work, very different speed

```python
# A 4096 x 4096 grid stored row by row (as in C, C++ and NumPy).
total = 0
for r in range(N):          # row by row: walks memory in order -> cache-friendly
    for c in range(N):
        total += grid[r][c]

for c in range(N):          # column by column: jumps 4096 elements each step
    for r in range(N):      # -> a new cache line almost every read
        total += grid[r][c]
```

In C or C++, the column-by-column version is commonly several times slower on large grids, even though it does exactly the same additions. (Pure Python hides much of this behind its own overhead; NumPy and compiled code show it clearly.)

---

## In the real world

:::real Google: "numbers everyone should know"
Google engineer Jeff Dean popularised a short list of latency numbers (L1 hit, RAM read, disk seek, a round trip across the world) and urged engineers to estimate with them before designing. The list is still widely shared because the ratios matter more than exact values. (Widely reproduced from his public talks.)
:::

:::real Apple silicon: memory close to the chip
Apple's M-series chips put the CPU, GPU and neural engine on one chip sharing one pool of memory, packaged right next to it. The GPU does not need to copy data across a slow bus from the CPU's memory, which helps graphics and machine-learning work. (From Apple's public announcements, simplified.)
:::

---

## Practice problem

A program reads 1 million random entries from a 4 GB array, then 1 million entries in order from the same array. Roughly how long might each take, and why?

:::answer Show the worked answer
- **Random:** almost every read misses all caches (4 GB is far larger than any cache) and goes to RAM: about 1,000,000 × 100 ns ≈ **0.1 seconds**.
- **In order:** each 64-byte line holds 16 four-byte entries, so only about 1 in 16 reads misses, and the prefetcher hides much of even that. Roughly 1,000,000 ÷ 16 × 100 ns ≈ 6 ms, and in practice often a few milliseconds: **10 to 50 times faster**.

Lesson: the order in which you touch memory can matter more than the number of operations. That is why arrays often beat linked lists in practice, even when big-O says they are equal.
:::

---

## Sources

- [Latency Numbers Every Programmer Should Know (popular gist based on Jeff Dean's and Peter Norvig's figures)](https://gist.github.com/jboner/2841832)
- [What Every Programmer Should Know About Memory (Ulrich Drepper, 2007, PDF)](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf)
- [Apple unleashes M1 (Apple Newsroom, 2020)](https://www.apple.com/newsroom/2020/11/apple-unleashes-m1/)
