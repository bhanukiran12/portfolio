---
title: Processes and threads
summary: A process is a running program with its own memory. A thread is one line of execution inside a process; threads in the same process share its memory. The operating system switches between them so fast that everything seems to run at once.
---

## A program versus a process

- A **program** is a file on disk, like `chrome.exe` or `python3`.
- A **process** is that program running: its code loaded into memory, plus its own data, open files and a current position in the code.

Open three terminal windows running Python and you have one program and **three processes**. Each has its own private memory; one crashing does not touch the others.

**What the OS keeps for each process** (in a record often called the process control block): an id (PID), its state, the saved CPU registers, its memory map, its open files and its owner.

---

## Process states

```flow
{"title":"The life of a process","w":720,"h":260,"nodes":[
 {"id":"new","label":"New","x":70,"y":130,"w":100},
 {"id":"ready","label":"Ready: waiting for a CPU","x":250,"y":130,"w":160},
 {"id":"run","label":"Running","x":470,"y":60,"w":120},
 {"id":"wait","label":"Waiting: for disk, network or a key press","x":470,"y":210,"w":200,"h":64},
 {"id":"done","label":"Finished","x":650,"y":60,"w":110}],
 "edges":[["new","ready"],["ready","run","scheduled"],["run","ready","time slice up"],["run","wait","asks for I/O"],["wait","ready","I/O done"],["run","done","exit"]],
 "steps":[
 {"text":"A new process is created, then placed in the ready queue.","on":["new","ready"],"edges":["new-ready"]},
 {"text":"The scheduler picks it and gives it a CPU core.","on":["run"],"edges":["ready-run"]},
 {"text":"Its time slice runs out, so it goes back to ready and another process gets the core.","on":["ready"],"edges":["run-ready"]},
 {"text":"It asks to read a file. Disks are slow, so it waits without using the CPU.","on":["wait"],"edges":["run-wait"]},
 {"text":"The data arrives, it becomes ready again, and is scheduled later. When its work is done, it exits.","on":["ready","done"],"edges":["wait-ready","run-done"]}]}
```

---

## Threads: many workers, one memory

A process can have several **threads**. Each thread has its own position in the code and its own stack, but they **share** the process's memory, open files and other resources.

| | Process | Thread |
|---|---|---|
| Memory | its own, private | shared with other threads in the process |
| Creating one | heavier | lighter |
| Talking to others | pipes, sockets, shared memory set up on purpose | just read and write shared variables |
| One crashes | others are safe | usually the whole process goes down |

Shared memory makes threads fast to coordinate, and also dangerous: two threads changing the same variable at once causes **race conditions** (covered in the concurrency lesson).

```python
import threading
count = 0
def work():
    global count
    for _ in range(100_000):
        count += 1          # not atomic: read, add, write
threads = [threading.Thread(target=work) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(count)                # can be less than 400000 without a lock
```

---

## Context switching

A CPU core runs one thread at a time. To run another, the OS saves the current thread's registers and loads the next one's. This **context switch** takes on the order of microseconds. Do it every few milliseconds across many threads and they all appear to run at once on a few cores.

Switching between threads of the same process is cheaper than between processes, because the memory map does not change.

---

## In the real world

:::real Google Chrome: one process per site
Chrome runs the browser, each tab's site, extensions and the GPU work in separate processes. If one page crashes, only its tab dies. Since 2018, Site Isolation puts different websites in different processes, so a malicious site cannot read another site's memory even through CPU bugs like Spectre. The cost is more memory. (From the Chromium project's public design documents.)
:::

:::real Android
On Android, each app runs in its own Linux process with its own user id, so apps cannot read each other's files. When memory runs low, Android kills background app processes, starting with the least important; that is why a long-unused app restarts from scratch. (From the Android developer documentation, simplified.)
:::

---

## Practice problem

A web server creates a new **process** for every request. Under load it uses a lot of memory and responses slow down. Suggest two better designs and their trade-offs.

:::answer Show the worked answer
1. **A pool of threads:** start, say, 50 threads once and reuse them for requests. Threads are cheaper to create and share memory such as caches. Trade-off: shared memory needs locks, and one thread crashing can bring down the whole process.
2. **A small pool of processes with an event loop each** (the Nginx and Node.js style): a few processes, about one per core, each handling thousands of connections with non-blocking I/O. Very memory-efficient for many idle connections. Trade-off: a long CPU-heavy task blocks every request on that process, so heavy work must go to separate workers.

Many real servers mix the two: a few processes for isolation, each with an event loop or a thread pool.
:::

---

## Sources

- [Operating Systems: Three Easy Pieces, free textbook (Arpaci-Dusseau, University of Wisconsin)](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- [Multi-process Architecture (Chromium design documents)](https://www.chromium.org/developers/design-documents/multi-process-architecture/)
- [Site Isolation (Chromium)](https://www.chromium.org/Home/chromium-security/site-isolation/)
- [Processes and app lifecycle (Android developers)](https://developer.android.com/guide/components/activities/process-lifecycle)
