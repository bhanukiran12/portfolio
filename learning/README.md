# Bhanu Beyond Learning (learning.bhanubeyond.com)

Free courses, built as static pages by `scripts/build-learning.mjs` (it runs as part of `npm run build`; run `npm run learning` to build only this site). Output goes to `public/learning/`, which is generated and not committed.

## Add a lesson (one file)

1. Write `learning/courses/<course>/<slug>.md`.
2. Make sure `<slug>` is listed under the right level in that course's `course.json`.
3. Build. Lessons in `course.json` without a file show as "Coming soon"; DSA lessons that list `viz` get an animation page until their chapter is written.

### Lesson format

```markdown
---
title: Lesson title
summary: One or two sentences shown under the title and in search results.
---

## First slide heading

Text, lists, tables, **bold**, `code`, [links](https://example.com).

---

## Second slide

A line holding only --- starts a new slide.
```

Special blocks:

| Block | What it makes |
|---|---|
| ```` ```python ```` then ```` ```cpp ```` right after | one code box with Python / C++ tabs |
| ```` ```viz monotonic-stack ```` | a registered step-by-step animation (names in `learning/viz/scenes-*.js`) |
| ```` ```flow ```` with JSON | an animated diagram: boxes, arrows and steps |
| ```` ```bars ```` with JSON | animated bars, for example token probabilities |
| `:::answer Title` … `:::` | a hidden worked answer |
| `:::real Title` … `:::` | a "real world" callout (company examples) |
| `:::tip`, `:::warn`, `:::note` | other callouts |

`flow` JSON: `nodes` (`id`, `label`, `x`, `y`, optional `w`, `h`), `edges` (`["from", "to", "label"]`), and `steps` (`text`, and lists of node ids in `on`, `done`, `warn`, `dim`, edge keys `"from-to"` in `edges`, `warnEdges`). The build checks every block and stops with a clear message if something is wrong.

## Content rules

- Every lesson ends with one practice problem and its answer.
- Company examples say where they come from and are marked as simplified; each lesson ends with a Sources slide linking papers, official docs or engineering blogs.
- Write in our own words; never copy text, code or pictures from courses, papers or problem sites.

## Animations

`learning/viz/engine.js` is the player (play, back, next, scrubber, speed, keyboard, your own input). Each scene in `scenes-dsa-*.js` runs the real algorithm and records frames, so the picture always matches the code. Test all scenes with the build: it runs every recorder once.
