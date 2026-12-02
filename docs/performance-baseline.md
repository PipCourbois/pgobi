# Performance baseline (Phase 6, step 1)

Measured on 2026-12-01 to decide whether WebGL is needed (see `docs/ROADMAP.md`, Phase 6 Performance).

## Setup

- Data: synthetic CSVs from `scripts/make_bench_csv.py`, 6 numeric columns and one text column (3 categories). Sizes: 10k, 50k and 100k rows.
- Backend: FastAPI dev server on `localhost:8000`.
- Frontend: Vite dev server on `localhost:5173`, opened in the built-in browser pane (Chromium).
- Plot: one scatterplot panel, X = v0, Y = v1, no colour or size encoding.
- Each size was loaded by setting the persisted dataset id, then reloading the page.

## Results (first render, from navigation start)

| Rows | Full rows downloaded (`/full`) | Points on screen | Rendered SVG glyphs |
|------|-------------------------------|------------------|---------------------|
| 10,000 | done at 1.9 s (took 0.3 s) | 2.0 s | 10,004 |
| 50,000 | done at 3.5 s (took 1.3 s) | 3.9 s | 50,004 |
| 100,000 | done at 6.9 s (took 3.9 s) | 9.2 s | 100,004 |

The extra 4 glyphs are the tick marks on the axes.

Reading the table: at 100k rows, about 2.3 s passes between the data arriving and the points appearing. Most of the first-render cost is drawing the SVG glyphs, and the download is the other large cost.

## Brushing (scatterplot, 100k rows)

Brush drags were sent as synthetic mouse events on the brush overlay. Time is measured from mouse-up.

| Brush | Rows selected | Brush state saved | Next painted frame |
|-------|---------------|-------------------|--------------------|
| Full plot area | 100,000 | 39 ms | 2.0 s |
| About 40% of the plot, centre | 89,045 | 50 ms | 2.4 s |

The state save is fast. The time is spent redrawing the 100k glyphs, not in the brush logic itself.

## Grand tour (main-thread work per tour update)

Measured while the tour was playing, with the brush cleared. Long tasks are the main-thread blocks the browser reported during a few seconds of playback.

| Rows | Tour updates every | Main-thread time per update (long tasks) |
|------|--------------------|------------------------------------------|
| 10,000 | about 1.0 s | 120–140 ms |
| 100,000 | about 2.0 s | 1.35–1.75 s |

With the tour paused, frames take 16.7 ms at 100k rows, so the cost comes from the tour's updates, not from the idle page.

The update interval at 10k rows (about 1 s) looks like the tour's default pace rather than a rendering limit. Check the speed slider before reading too much into it.

## Caveats

- Dev server build (Vite, not production). Production numbers may be lower.
- Single run per measurement, no warm-up runs.
- Windows machine, single browser.
- Synthetic data, so the number of rows drawn is the only thing that changes the cost.

## After step 2: WebGL scatterplot (100k rows)

The scatterplot now draws points on a WebGL canvas above 10,000 rows. Axes, brush overlay and tooltips stay SVG. Same machine and method as above, with the tour panel removed for the brush numbers.

| Measure | SVG (before) | WebGL (after) |
|---------|--------------|---------------|
| First draw after data arrives | 2.3 s | 0.2 s |
| Brush state saved (full area) | 39 ms | 205 ms |
| Next painted frame after brush | 1.97 s | 0.55 s |

Total time to first points is still about 6 s at 100k rows, because the full-row download takes that long. The render itself is no longer the bottleneck.

Not checked yet: frame rate while panning or brushing with WebGL, and the grand tour (still SVG, 100k paths). The brush saving is slower than before (205 ms vs 39 ms); the likely cause is per-point work in React, not the drawing.

Known limitations of the WebGL path:
- SVG export and PNG export do not include the points, because the canvas sits in a foreignObject.
- Filled points have no outline, and points have no hover enlargement.

## After step 2b: WebGL grand tour (100k rows)

Above 10k rows the tour draws its points on one WebGL canvas. Only the positions are rewritten each frame; colours, sizes and shapes are repacked when a brush or encoding changes. Axes, the brush overlay and the index chart stay SVG.

- Measured in the same dev-server setup, with the tour playing in a narrow pane: about 60 frames per second (requestAnimationFrame count over 2 s).
- Brushing a region while the tour plays saved the brush and kept the points moving, with no freeze. This was the 100k freeze seen in the baseline.
- Not yet measured: main-thread time per frame with the profiler, and the frame rate at a wide pane size. The per-frame projection and index score still run in JavaScript over 100k rows.

## Conclusion for step 2

- First render, brush redraw and tour updates all slow down roughly with row count, and at 100k rows each is over a second.
- At 100k rows the scatterplot takes about 9 s to first render and about 2 s to repaint after a brush, and each tour update takes 1.4–1.8 s of main-thread time.
- These numbers support a WebGL renderer for large datasets (step 2). The threshold of about 10k points in the roadmap also looks right: at 10k rows the tour still spends about 130 ms per update.
