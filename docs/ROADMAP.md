# pgobi - Comprehensive Development Roadmap

**Project**: pgobi - Modern GGobi Clone
**Type**: Multi-dimensional data visualization tool
**Goal**: Full-featured web-based GGobi with modern UX and cloud capabilities

---

## Status Overview

### Current State (as of 2026-12-01)

**Progress**: Phases 1-5 ✅ Complete | Phase 6 🏗️ In progress | Phase 7 🏗️ In progress

| Phase | Description | Status | Progress |
|-------|-------------|--------|----------|
| **Phase 1** | Foundation & Data Pipeline | ✅ Complete | 100% |
| **Phase 2** | Basic Scatterplot with Brushing | ✅ Complete | 100% |
| **Phase 3** | Linked Visualizations | ✅ Complete | 100%: 1-D plots (histogram, density, box, violin, small multiples) and linked brushing |
| **Phase 4** | Projection & Tour Tools | ✅ Complete | Grand tour with random and guided modes, saved views, path recording, index chart; PCA, t-SNE, UMAP, projection switcher. Guided LDA checked on screen |
| **Phase 5** | Advanced Features | ✅ Complete | Transformations, point labels and inspector, categorical axes, bar and mosaic plots, angle brush, correlation matrix, 1-D plots (histogram, density, box, violin checked on screen by Playwright) |
| **Phase 6** | Production & Polish | 🏗️ In progress | Rescoped 2026-12-06 to ~1,000-row datasets and no further test expansion. Done: WebGL, session save/share, testing (backend 97%, 11 Playwright E2E tests), user guide. Open: loading a session from a file (browser check), developer docs and README, deployment |
| **Phase 7** | Design, Themes & Layout | 🏗️ In progress | Steps 1-4 done: plots read a theme object; preview page at `/?view=themes`; user picked Scientific and Dark, which are built and chosen from the header "Plot theme" picker (saved, synced across tabs). Step 5 started: point plots and projections fit and follow their panel size |

### What's Working Now

**Frontend Visualizations** (React + D3.js):
- ✅ Scatterplot with rectangular brush selection
- ✅ Parallel Coordinates with per-axis brushing
- ✅ SPLOM (Scatterplot Matrix) with pairwise views
- ✅ Linked brushing across all three visualizations
- ✅ Color and size encoding from column data
- ✅ Responsive axis controls and dimension selection

**State Management** (Zustand):
- ✅ Dataset store (metadata, preview data)
- ✅ Visualization store (axes, encodings, brush state)
- ✅ Activity store (localStorage-persisted event log)

**Backend** (FastAPI + Pandas):
- ✅ CSV upload endpoint with validation
- ✅ Data parsing (20-row preview: head + tail)
- ✅ Metadata extraction (dtypes, column names)

---

## Architecture Principles

### Rigid Structure (What's Next)
Each phase has:
1. **Clear deliverables** - Specific features that must work
2. **Success criteria** - Checklist before moving on
3. **Critical files** - Exactly what needs to be built/modified
4. **Testing requirements** - Minimum viable testing before done

### Flexible Adaptation (How to Grow)
When new requirements come in:
1. **Categorize** - Which phase does this belong to?
2. **Prioritize** - Does it block current work or can it wait?
3. **Document** - Add to "Future Enhancements" section of that phase
4. **Re-estimate** - Adjust phase timelines if needed

**Rule**: Complete current phase core features before adding nice-to-haves

---

## Phase 3: Linked Visualizations (80% Complete)

### Remaining Tasks

**Goal**: Complete multi-view linking and polish the three-plot system

**Core Features**:
1. ✅ **Brush Persistence**: Save brush state to localStorage and restore on reload (Zustand `persist` in `visualizationStore`)
2. ✅ **Tooltips on Hover**: done for all three plots (hover is hit-tested from the brush overlay). Real-mouse check pending
3. ✅ **Full Dataset Fetching**: `GET /api/datasets/{id}/full` returns every row; plots use it when loaded (preview until then)
4. ✅ **Export Visualizations**: PNG/SVG export for each plot (buttons above each plot; exports are logged)
5. ✅ **Activity Log UI**: Visual display of logged events, newest first, with times and a clear button

**Success Criteria**:
- [x] Brush selections persist across page reloads
- [x] Hovering over a point shows tooltip with all column values (all three plots; real-mouse check pending)
- [x] Can load full dataset (tested with 10k+ rows)
- [x] Can export each visualization as PNG or SVG
- [x] Activity log displays in UI with timestamps and event types
- [ ] Smooth performance with 10,000 data points

**Critical Files**:
```
backend/app/api/routes/datasets.py      # Add GET /datasets/{id}/full endpoint
frontend/src/stores/visualizationStore.ts  # Add persist middleware
frontend/src/components/visualizations/Tooltip.tsx  # New tooltip component
frontend/src/lib/d3/tooltip.ts          # D3 tooltip logic
frontend/src/lib/export.ts              # SVG/PNG export utilities
frontend/src/components/activity/ActivityLog.tsx  # Activity log UI
```

---

## Phase 4: Projection & Tour Tools (THE Signature Feature)

### Status (2026-11-29)

- ✅ **Grand tour MVP:** animated 2-D projections of all numeric columns, with Play/Pause and a speed slider. The motion is smooth in the current version.
- ✅ **PCA:** `GET /api/datasets/{id}/pca`, with a scree plot, loadings table and PC1-vs-PC2 scatter.
- ✅ **t-SNE:** `GET /api/datasets/{id}/tsne`, with a perplexity slider and final KL cost. 28 s for 10k rows on synthetic data, close to the 30 s target.
- ✅ **UMAP:** `GET /api/datasets/{id}/umap`, with neighbour and min-distance dropdowns. Uses `umap-learn` 0.5.5 (in requirements). A background warm-up at server start compiles UMAP, so the first request on 10k rows takes about 10 s (was about 36 s).
- ✅ **Controls:** t-SNE perplexity and UMAP neighbours/min-distance are dropdowns, not sliders, so each choice runs once. Sliders started a run for every tick.
- ✅ **Brushing in projections:** PCA, t-SNE, UMAP and the grand tour all brush and highlight the same rows as the other views.
- ✅ **Tour direction and basis:** Forward/Backward toggle (backward retraces visited frames) and a live projection basis table showing each column's weight on the X and Y axes. Browser-checked (2026-11-30): both values change in each direction, no console errors.
- ✅ **Tour extras:** 100+ dimension check. Tour math in vitest (10k rows): about 1.2 ms per frame at 100 columns, 3.7 ms at 200. Browser check with 120 columns and 2,000 rows (2026-11-30): the tour moves both ways, the basis table lists all 120 columns in a 500 px scrolling box, and the tour's own DOM work is small. The page also ran at about 2 fps in the browser pane, even with the tour paused; the cause is not yet identified (see the matrix-plot cap below).
- ✅ **Tour path recording and playback**: Record path, Play path and Stop path in the grand tour panel. Frames are sampled 10 per second, up to 3 minutes; a path clears when the columns change, and is kept in memory only (a reload loses it). Browser-checked 2026-11-30: 2 seconds recorded, played back, Stop disappears at the end, and changing columns clears the path.
- ⏳ **Guided tours** (holes, central mass, LDA). Holes and central mass are done: a Random/Guided toggle in the grand tour, with an index picker. Guided moves hill-climb toward a higher index (30 random trials per move). Index formulas follow `tourr` (R package); not yet checked against Cook and Swayne (2007). Browser-checked (2026-11-30): guided moves happen, both picker options show, no JS errors. Index value shown live in the panel, and LDA added: the share of the view's spread between class centres, with a class column picker (categorical columns only). LDA is our own definition, not tourr's. Browser-checked (2026-11-30): the readout updates, and the LDA option and class picker work on species. Checked on screen (2026-12-01, `frontend/e2e/guided-lda.spec.ts`, three classes in four columns): in two runs, guided LDA reached a plateau near 0.89 within about 4 seconds. The first reading differed between runs (0.80, then 0.89). The readout dips while a move is in progress (one run fell to 0.47 before recovering), because it shows the frame being drawn between moves.
- ✅ **Projection method switcher**: a "Projection" panel type picks PCA, t-SNE or UMAP (switching browser-checked).
- ✅ **Workspace (pages and free-form panels):** tabs, drag-and-resize panels, saved layout, one browser tab per page, and cross-tab sync. Per-panel settings are still to do (see the Workspace section below).
- **Known gaps:** projection results are not cached on the server (Phase 6); the workspace panel is too narrow for the tour's basis table next to the plot (clipped at the right edge); the SPLOM draws every pair of columns, so its element count grows as columns² × rows (a 10-column SPLOM on 2,000 rows draws about 181,000 elements). Capping columns at 10 limits the grid to 100 cells but does not remove this cost. Next: draw points on canvas or sample rows for large matrices.
- **Matrix plots (SPLOM and parallel coordinates):** at most 10 columns. The checkboxes stop at 10, saved layouts with more show the first 10 with a note, and "Suggest 10" picks columns with the most even spread, skipping any that correlate above 0.9 with one already picked (`lib/dimensionSuggestion.ts`, 14 tests). Browser-checked on 120 columns: 10 picked, 110 disabled. Not yet checked: the over-limit note on a saved layout.
- **Tests at this point:** backend 31 passing, frontend 64 passing.

### Approach (decided)

- **Grand tour runs in the browser.** Each animation frame is a cheap 2-D projection, so 30+ FPS needs no server round-trip.
- **PCA, t-SNE and UMAP run on the backend** (scikit-learn; `umap-learn` added to requirements). They run once per request.
- **Order:** grand tour (MVP: random frames, linear interpolation, re-orthonormalized) → PCA → t-SNE → UMAP → guided tours.
- Projected points keep their row index, so brush state carries over.

### Core: Grand Tour

**Goal**: Implement GGobi's signature feature - automated exploration of high-dimensional data through continuous projections

**What is a Grand Tour?**
A grand tour is a smooth animation that shows all possible 2D projections of high-dimensional data. The projection plane rotates continuously through the data space, revealing structure invisible in static views.

**Implementation**:
1. **Tour Engine** (`backend/app/services/tour.py`):
   - Generate smooth interpolation paths between random projection bases
   - Support multiple tour types: grand tour, guided tour, manual tour
   - Control speed, pause, step forward/back

2. **Projection Mathematics** (`backend/app/services/projection.py`):
   - Implement Geodesic Interpolation on the Grassmannian manifold
   - Generate orthonormal projection bases
   - Smooth transitions between bases using Givens rotations

3. **Frontend Animation** (`frontend/src/components/visualizations/TourPlot.tsx`):
   - Render animated scatterplot with current 2D projection
   - Display projection vectors/loadings
   - Tour controls: play/pause, speed, step, reset

**Success Criteria**:
- [x] Grand tour animates smoothly (per-frame work ~4 ms for 10k points; constant pace with time-based steps; confirmed by eye on 2026-11-30)
- [x] Can pause/resume tour at any point
- [x] Can manually control tour direction
- [x] Display shows current projection basis
- [ ] Works with 100+ dimensions
- [x] Can brush during tour (points follow in projection space). Browser-checked 2026-11-30 with the tour playing: the brush takes the points inside the box at release (20 rows, the same set as the marker positions read just before release).

**Critical Files**:
```
backend/app/services/tour.py            # Tour path generation
backend/app/services/projection.py       # Projection math (Grassmannian)
backend/app/api/routes/projections.py    # Tour data endpoints
frontend/src/components/visualizations/TourPlot.tsx  # Tour visualization
frontend/src/lib/d3/tour.ts             # D3 tour rendering
frontend/src/stores/tourStore.ts        # Tour state (playing, speed, basis)
```

### Guided Tour

**Goal**: Optimize projection to reveal specific structure (clusters, outliers, correlations)

**Types**:
- **Holes Tour**: Find projections with central hole (separated clusters)
- **Central Mass Tour**: Find projections with concentrated center
- **LDA Tour**: Maximize class separation
- **PCA-guided**: Follow principal component directions

**Implementation**:
- Optimization algorithm chooses next projection based on projection pursuit index
- User selects target structure to reveal
- Tour path follows gradient of pursuit index

**Success Criteria**:
- [x] Can select pursuit index (holes, central mass, LDA). Random/Guided toggle with an index picker; browser-checked 2026-11-30
- [x] Tour converges to interesting projections. Simulated (`frontend/src/lib/tour/guidedConvergence.test.ts`, 2026-12-01): on three clusters in four dimensions, holes and LDA never fall with each move, rise by more than 0.05 from the random start, and gain at most 0.02 over the last 10 of 60 moves. Tested with one seed. Seen on screen for LDA (see the guided tours section)
- [x] Can save interesting views and return to them (Save view, Show, Delete in the grand tour panel; views are kept in the panel's settings. Browser-checked 2026-11-30: save, show matches the saved frame and pauses the tour, delete. A view can be shown only while the panel keeps the same columns in the same order.)
- [x] Display shows pursuit index value over time (live readout, and a chart of the last ~75 s that restarts when the index or class column changes; browser-checked 2026-11-30)

---

### PCA & Dimensionality Reduction

**Goal**: Project high-dimensional data to lower dimensions for visualization

**Methods to Implement**:
1. **PCA** (Principal Component Analysis)
   - Standard linear method
   - Show scree plot (variance explained)
   - Select number of components

2. **t-SNE** (t-Distributed Stochastic Neighbor Embedding)
   - Nonlinear, preserves local structure
   - Adjustable perplexity parameter
   - 2D and 3D projections

3. **UMAP** (Uniform Manifold Approximation and Projection)
   - Faster than t-SNE, preserves global structure
   - Adjustable n_neighbors, min_dist
   - 2D and 3D projections

**Implementation**:
```
backend/app/services/dimensionality_reduction.py  # PCA, t-SNE, UMAP
backend/app/api/routes/projections.py             # Projection endpoints
frontend/src/components/projections/ProjectionControls.tsx  # Method selector, params
frontend/src/components/projections/ProjectionPlot.tsx      # Rendered projection
frontend/src/stores/projectionStore.ts            # Projection state
```

**Success Criteria**:
- [x] PCA shows scree plot and loadings
- [x] t-SNE runs in <30 seconds for 10k points (28 s measured on synthetic 4-column data; close to the limit)
- [x] UMAP runs in <15 seconds for 10k points (first request on a fresh server ~10 s after a startup warm-up; later requests ~9–14 s)
- [ ] Can switch between projection methods
- [x] Can adjust algorithm parameters (perplexity, n_neighbors, min distance)
- [x] Projected points inherit brush state from original dimensions
- [x] Brushing works in every point plot (PCA, t-SNE, UMAP, grand tour) and selects the same rows as the other views (browser-checked on UMAP; brush box clears on release)

---

## Workspace: Pages and Free-Form Panels (decided)

**Goal:** view plots on different pages, with several plots side by side on each page. Plots stay linked.

**Decisions (from the user):**
- **Free-form layout:** panels can be dragged and resized, not placed on a fixed grid.
- **Per-panel settings:** each panel has its own axes, dimensions and projection options. Colour, size and brushing stay shared, so every panel on every page stays linked.

**Design:**
- **Pages** are tabs across the top (create, rename, delete). Each page holds its own panels.
- **Panels** each show one plot type (scatterplot, parallel coordinates, SPLOM, PCA, t-SNE, UMAP, grand tour). Each panel stores its own settings.
- **Linking:** brushing in any panel highlights the same rows in every other panel, on every page.
- **Persistence:** pages and panel layouts are saved in the browser, so a refresh keeps them.

**Steps:**
1. ✅ Workspace data model (pages, panels, layout, per-panel settings), tested without any UI (`frontend/src/lib/workspace.ts`, 9 tests).
2. ✅ Page tabs and free-form panel layout (drag and resize), saved in the browser (`WorkspaceView`, `PanelCard`, `workspaceStore`). Built with `react-grid-layout` 1.4.4. Browser-checked: tabs, seven standard panels, headers.
2b. ✅ Pages in browser tabs: each page has an address (`?page=<id>`), an "Open in new tab" button, and the stores sync across tabs of the same browser profile (`storageSync`, `pageLink`). Browser-checked: a second tab opened from the address shows the page, and an added plot appears in both tabs. Brushing sync is wired the same way but not browser-checked yet.
3. ✅ Each plot takes its settings from its panel. Scatterplot X/Y axes and parallel/SPLOM dimensions are stored per panel (`lib/panelSettings.ts`, 10 tests; the axes fall back to the global default for new panels). Browser-checked (2026-11-30): two scatterplots with different X axes stay independent, and a parallel dimension change does not touch the SPLOM panel; both survive a reload. Not yet checked: the same for PCA, t-SNE, UMAP and the grand tour, which use all numeric columns and have no per-panel choice yet.
   - **Shared encodings (decided):** colour by, size by, glyph and fill are set once for the whole workspace, not per panel. Every point plot uses the same encodings, so a colour means the same group everywhere. Axes and column choices stay per panel. Today colour and size exist only in the scatterplot panel's controls.

**Shared encodings:** step 1 done: the encoding store (`encodingStore`, `lib/encodings.ts`, saved as `pgobi-encodings`, synced across tabs), with the scatterplot's Colour by and Size by controls and readers using it. Browser-checked: Size by rainfall gives the scatterplot 20 different dot sizes. Step 2 done: colour by and size by now apply to every point plot (scatterplot, parallel coordinates, SPLOM, PCA, t-SNE, UMAP, grand tour). Brushed points stay amber so brushing still stands out. Browser-checked on a species dataset: 3 colours and 30 sizes in the scatterplot, UMAP and t-SNE. Step 4 done: shape (glyph), shape by a category, fill (filled or hollow) and fill by a column are shared by every point plot. Parallel coordinates draws hollow rows as dashed lines and puts each row's shape where its line starts. Browser-checked: 30 scatterplot markers, 15 filled and 15 hollow when filled by a numeric column, and 15 dashed lines in parallel coordinates. Brushing still uses each marker's stored position; re-check brushing in a browser.

**Shared encodings (planned):**
- **Colour by** (categorical column) and **Size by** (numeric column), applied to every point plot on every page.
- **Glyph** (dot, square, triangle, diamond, …), chosen by the user, optionally by a categorical column.
- **Fill**: filled or hollow glyphs, optionally driven by a column.
- Together these let brushing use three dimensions at once: colour, glyph and filled/hollow. Brushing still selects rows the same way and stays linked across every panel.
- Scope: glyph shapes need drawing in every point plot. Projection plots, the grand tour and the scatterplot matrix are the places this affects most.
- **Glyph by / fill by:** a column can pick the shape (categories cycle through the shapes) or the fill (a categorical column alternates filled and hollow; a numeric column fills the rows above its median).
- **Parallel coordinates (decided):** a line has no fill to show, so hollow rows are drawn with dashed lines, and the glyph is drawn as a marker where each line starts (on the first axis). Colour and size already work on lines.
- **Implementation:** markers are SVG paths placed by a shared helper that stores each marker's position, so brushing and the hover tooltips still find the points.
- Stored in the workspace store, so they survive a refresh and sync across tabs like the layout.
4. Verify linking across pages and panels; update docs.

## Brush Styles (decided)

**Goal:** brushing with colour, shape and fill, so one view can show interactions such as country × age group.

**Decisions (from the user):**
- **Controls:** one control bar above the panels holds Colour By, Size By, Shape By and Fill By, plus a brush style group (colour, shape, fill). Axes stay per panel.
- **Brush style is chosen before brushing.** The style in the bar applies to the rows the next brush selects.
- **Each brush keeps its own style.** Several brushes can be on screen at once, each with its own colour, shape and fill.
- **Unbrushed rows keep their column styling** (Colour By, Shape By, Fill By, Size By). With no column styling, they use the default: blue, filled, circle.
- **Overlap:** if a row is in more than one brush, the most recent brush sets its style.
- **Default brush style:** orange, filled, circle (the current brush colour).
- **Reset brushes** clears every brush. Rows return to their column styling (default blue, filled, circle when none is set). *Confirmed: reset clears the brushes only. The column settings stay. This can be changed later.*

**Steps:**
1. ✅ Brush list in the brush store: each brush holds its rows and its style; the most recent brush wins for overlapping rows. Built as `lib/brushes.ts` (8 tests) and `stores/brushStore.ts` (3 tests), saved as `pgobi-brushes` and synced across tabs. Not yet connected to the plots.
2. ✅ Control bar above the panels (`components/workspace/EncodingBar.tsx`): Colour By, Size By, Shape By, Fill By, the new-brush style group (colour, shape, fill) and Reset brushes. The scatterplot panel keeps only the X and Y axes and a brushed-count line with Reset brushes.
3. ✅ Brush styling on every point plot (scatterplot, PCA, t-SNE, UMAP, tour, SPLOM, parallel coordinates), with Reset brushes. Filled brushes now outline in their own colour (was a fixed amber). Type-check clean; 99 frontend tests pass.
4. ✅ Browser check (2026-11-30): two brushes (orange circle, then red hollow triangle) over the same rows; the most recent brush wins. Reset brushes clears all brushes and returns rows to column styling. Brushes sync both ways between two tabs of the same page. Not checked: overlap where the second brush covers only part of the first.

## Phase 5: Advanced Features

### 1D Plots

**Goal**: Visualize univariate distributions and marginals

**Plot Types**:
1. **Histogram**: Binned distribution with adjustable bin count
2. **Density Plot**: Kernel density estimation (KDE)
3. **Box Plot**: Five-number summary (min, Q1, median, Q3, max)
4. **Violin Plot**: Combined box plot + density

**Implementation**:
```
frontend/src/components/visualizations/Histogram.tsx
frontend/src/components/visualizations/DensityPlot.tsx
frontend/src/components/visualizations/BoxPlot.tsx
frontend/src/lib/d3/distributions.ts              # 1D plot rendering logic
```

**Success Criteria**:
- [x] All 1D plot types render correctly. Histogram, density, box and violin each draw on screen with no page errors (Playwright, `e2e/one-d-plots.spec.ts`, 2026-12-01). Histogram and violin screenshots checked by eye
- [x] Linked brushing: brushing in 1D highlights in 2D and vice versa. Browser-checked (2026-11-30) in both directions with synthetic mouse events: a histogram or density drag brushes rows that the scatterplot counts; a scatterplot brush of 17 points shows as 17 in the histogram's bars (7 amber bars) and 17 amber ticks on the density curve. Real mouse drags didn't register in the browser pane, so please try one by hand.
- [x] Can display multiple 1D plots in a grid (small multiples): Small multiples panel, three across, starts with the first 12 numeric columns, capped at 24; switch between histograms and density curves; a drag in any cell brushes rows everywhere. Browser-checked 2026-11-30 on species (3 cells; switch and cell brush work). The 24-column cap is not yet checked on screen.
- [x] Adjustable bin count for histograms (3–100, Histogram panel; browser-checked 2026-11-30: 20 bars by default, 8 after the change, column picker works)
- Status (2026-11-30): histogram, density and box plots are built. Brushing works both ways (drag on a histogram or density plot brushes rows; brushed rows show amber in histogram bars, density ticks and box ticks). Box plot: one box per column, standardized to a shared axis, outliers beyond 1.5 box-widths, browser-checked (3 boxes, 17 brushed rows shown as 51 ticks). Violin plot: a mirrored density per column with the box and median inside, on the same standardized axis, browser-checked (3 shapes, 51 brushed ticks for 17 rows). Only small multiples are still open in the 1D section.
- [x] KDE bandwidth selection for density plots (Density panel: Gaussian kernel, Silverman's rule as the default, bandwidth slider 0.25× to 3×; browser-checked 2026-11-30: curve draws, slider and reset work, no JS errors)

---

### Variable Transformations

**Status (2026-12-01)**: built. Transforms run in the browser (`lib/transformations.ts`), not on the server, so each one adds a column with the same rows. PCA, t-SNE and UMAP run on the server and skip transformed columns (the panel says so). Browser-checked: a log transform appeared in the column pickers and the activity log.

**Goal**: Apply mathematical transformations to variables for normalization or exploration

**Transformations**:
- Log transform (handle zeros)
- Square root
- Inverse
- Box-Cox
- Standardization (z-score)
- Min-max normalization
- Rank transformation

**Implementation**:
```
backend/app/services/transformations.py          # Transformation functions
backend/app/api/routes/transformations.py         # Apply transformation endpoint
frontend/src/components/transforms/TransformPanel.tsx  # Transform UI
frontend/src/stores/datasetStore.ts              # Store transformed data
```

**Success Criteria**:
- [x] Can apply transformations to individual columns (Transformations panel: pick a column and a transform, Apply; Box-Cox takes λ)
- [x] Can undo transformations (Undo last, and × on each transform to remove it)
- [x] Transformations persist in activity log ("Added / Undid / Removed transform …")
- [x] Transformed columns appear in axis selectors (scatterplot axes, colour, size, histogram, parallel coordinates, small multiples)
- [x] Original data always available (each transform adds a column; originals are untouched)

---

### Advanced Brush Modes

**Goal**: Extend beyond rectangular brushing to complex selections

**Brush Types**:
1. **Polygon Brush**: Click to define vertices, close to select
2. **Lasso Brush**: Freehand drawing
3. **Angle Brush**: Select wedge-shaped region from origin
4. **Additive/Subtractive**: Add to existing selection, remove from selection

**Implementation**:
```
frontend/src/lib/d3/brushModes.ts                # Polygon, lasso, angle brush logic
frontend/src/components/visualizations/BrushModeSelector.tsx  # Mode selector UI
frontend/src/stores/visualizationStore.ts        # Brush mode state
```

**Success Criteria**:
- [x] All brush modes work in scatterplot (rectangle, lasso and polygon; browser-checked 2026-11-30: lasso 12 points, polygon 9 points)
- [x] Can switch brush modes via UI (Selection shape and Selection mode buttons above the scatterplot)
- [x] Polygon brush closes on double-click, on a click on the first corner, or on Enter (with three corners or more); Escape cancels a shape in progress. The shape's outline no longer blocks clicks inside it (that blocking made polygons hard to finish). Browser-checked: closing by a click on the first corner selected 42 rows. Enter is not yet browser-checked.
- [x] Lasso brush captures freehand path (follows the mouse while held, closes on release)
- [x] Additive/subtractive modify existing brush (Remove mode: the same polygon took its 9 points back out, count 0)
- [x] Angle brush: press at the origin, drag to sweep a wedge from the first movement's direction to the pointer, release to select. Browser-checked (wedge drew while dragging and cleared on release). Other plots keep the rectangle brush.

---

### Point Identification

**Goal**: Inspect individual data points and label them

**Features**:
- Click point to show full row data
- Label points with text annotations
- Persistent labels across plots
- Export labeled data

**Implementation**:
```
frontend/src/components/visualizations/PointInspector.tsx  # Point details modal
frontend/src/components/visualizations/LabelEditor.tsx     # Label annotation UI
frontend/src/stores/labelsStore.ts                        # Label state
```

**Success Criteria**:
- [x] Shift-click a point to open the inspector with all column values (plain click is taken by brushing and polygon corners). Browser-checked.
- [x] Can add text label to any point (inspector's Label box; labels are per row, so they show in every plot)
- [x] Labels display on hover (in the hover tooltip). Browser-checked.
- [x] Labels persist across page reloads (localStorage, cleared by Reset All)
- [x] Can export data with labels as new column (Export labelled CSV: all original columns plus a `label` column)

---

### Categorical Variable Support

**Goal**: Handle categorical (non-numeric) variables properly

**Features**:
- Automatic color encoding for categorical variables
- Jittering for categorical axes (prevent overplotting)
- Mosaic plots for categorical × categorical
- Bar charts for category counts

**Implementation**:
```
frontend/src/lib/d3/categorical.ts               # Jittering, color scales
frontend/src/components/visualizations/MosaicPlot.tsx  # Mosaic plot
frontend/src/components/visualizations/BarChart.tsx    # Bar chart
```

**Success Criteria**:
- [x] Categorical variables auto-detect from metadata (text dtype, as the dataset types them)
- [x] Categorical axes jitter points to avoid overlap (scatterplot axes: one position per category, fixed jitter per row). Browser-checked: X axis set to species showed setosa, versicolor, virginica
- [x] Color scale automatically assigned to categories (Colour By, existing)
- [x] Mosaic plot shows categorical relationships (Mosaic plot panel: two text columns, stacked by the second). Browser-checked
- [x] Bar chart shows category distributions (Bar chart panel). Browser-checked

---

### Correlation Matrix

**Goal**: Display pairwise correlations between all numeric variables

**Features**:
- Heatmap of correlation coefficients
- Click cell to open scatterplot of that pair
- Sort by correlation strength
- Export correlation table

**Implementation**:
```
backend/app/services/correlations.py             # Compute correlation matrix
backend/app/api/routes/correlations.py            # Correlation endpoint
frontend/src/components/visualizations/CorrelationMatrix.tsx  # Heatmap
```

**Success Criteria**:
- [x] Correlation matrix displays for all numeric columns (Correlation matrix panel; up to 24 columns, computed in the browser rather than on the server)
- [x] Clicking cell opens scatterplot of that pair (the pair's scatterplot appears under the matrix with its r value; browser-checked 2026-11-30)
- [x] Can sort by correlation strength (strongest absolute correlation first; browser-checked)
- [x] Can filter by correlation threshold (e.g., |r| > 0.5): a |r| slider greys out weaker cells and hides their values, keeping the grid in place; the diagonal always shows. Browser-checked 2026-11-30 (threshold 0.5 greys all six off-diagonal cells on species).
- [x] Export correlation table as CSV (Export CSV button; the file itself not yet opened in a spreadsheet)

## Phase 6: Production & Polish

### Performance Optimization

**Goal**: Handle large datasets efficiently

**Optimizations**:
1. **WebGL Rendering**: Replace SVG with WebGL for 100k+ points
   - Use `regl` or `deck.gl` for GPU-accelerated rendering
   - Maintain SVG for smaller datasets (<10k points)
   - Automatic switch based on data size

2. **Data Sampling**: Intelligent sampling for preview
   - Stratified sampling to preserve distribution
   - Progressive refinement as user zooms
   - Full data only when needed

3. **Backend Optimization**:
   - Caching computed projections (PCA, t-SNE, UMAP)
   - Incremental tour path computation
   - Streaming large datasets in chunks

**Implementation**:
```
frontend/src/lib/webgl/scatterplot.ts         # WebGL scatterplot renderer
frontend/src/lib/webgl/tour.ts                # WebGL tour renderer
backend/app/services/cache.py                 # Redis caching for projections
backend/app/services/sampling.py              # Stratified sampling
```

**Rescoped 2026-12-06:** most users will have about 1,000 rows, so the target size is 1,000 rows. Work at 10k rows and above is best effort, and the 100k criteria below are dropped (kept for the record). The WebGL path stays as it is.

**Success Criteria**:
- [x] 1,000 rows render and brush without visible lag (first render 181 ms, `frontend/e2e/bench.spec.ts`)
- [ ] ~~100k points render at 60 FPS with WebGL~~ Dropped (step 2 done: scatterplot and grand tour draw with WebGL above 10k rows; scatterplot first draw 0.2 s after data, brush repaint 0.55 s at 100k; tour ~60 fps in a narrow pane, not yet profiled at a normal size; WebGL export still omits points)
- [ ] ~~Can brush 100k points with <100ms lag~~ Dropped
- [ ] ~~PCA/t-SNE/UMAP results cached and reused~~ Deferred: at 1,000 rows a projection takes seconds at most
- [ ] ~~Smooth degradation when switching between SVG/WebGL~~ Dropped

---

### Data Persistence & Sessions

**Goal**: Save and restore complete analysis sessions

**Features**:
1. **Session Save**: Export entire application state
   - All visualizations and their settings
   - Brush selections and labels
   - Activity log
   - Transformation history

2. **Session Restore**: Load saved session
   - Restore data, plots, brush state
   - Continue where left off

3. **Shareable Links**: Generate URL with session state
   - Encode minimal state in URL hash
   - Others can view (read-only) or fork session

**Implementation**:
```
frontend/src/lib/session.ts                   # Session serialization/deserialization
backend/app/api/routes/sessions.py            # Session storage endpoints
frontend/src/stores/sessionStore.ts           # Session state management
```

**Success Criteria**:
- [x] Can save session to file (JSON). "Save session" in the header; file download not yet opened in an editor
- [ ] Can load session from file. "Load session" written and unit-tested; not yet browser-checked (the pane cannot pick a file)
- [x] Shareable URL generates correctly. "Copy share link" (compressed session in the URL fragment, 8000-character limit); browser-checked: the link restores the session in the pane's browser after a reload. Opening it confirms before replacing state
- [x] Session includes all application state, except the activity log in share links (the log can be megabytes; see the backlog item "Activity log size")
- [x] Loading session restores exact UI state (browser-checked on the share link round trip: workspace restored byte for byte)

---

### Testing & Quality Assurance

**Goal**: Ensure reliability and correctness

**Testing Strategy**:
1. **Unit Tests**:
   - All backend services (transformations, projections, tours)
   - All frontend stores (Zustand state logic)
   - D3 rendering functions (pure functions)

2. **Integration Tests**:
   - API endpoints (upload, fetch, projections)
   - Frontend-backend communication
   - Data flow through application

3. **E2E Tests**:
   - Critical user flows (upload → visualize → brush → export)
   - Tour animations and controls
   - Multi-plot linking

4. **Performance Tests**:
   - Render speed with varying dataset sizes
   - Memory usage monitoring
   - Animation frame rate (should be 30+ FPS)

**Tools**:
- Backend: `pytest` + `pytest-cov`
- Frontend: `vitest` + `@testing-library/react`
- E2E: `playwright`

**Rescoped 2026-12-06:** the test suite is large enough. New tests are added only where they guard the behaviour of new code, not to raise coverage figures. The component-coverage target, further E2E flows and the 100k benchmark are dropped (kept below for the record). Existing tests stay.

**Success Criteria**:
- [x] 80%+ backend code coverage. 97% (31 tests, `pytest --cov`); lowest files: `api/routes/datasets.py` 90%, `services/data_parser.py` 96%
- [ ] ~~70%+ frontend component coverage~~ Dropped. Not met when dropped. Overall frontend statement coverage is 54.2% (52 files, 335 tests, `vitest --coverage`), up from 27.5%. Component-only coverage not measured. Still uncovered: the visualization components (Scatterplot, TransformPanel, TourPlot, the 1-D plots, SPLOM, ParallelCoordinates, CorrelationMatrix, PCA/t-SNE/UMAP views)
- [x] E2E critical paths pass (rescoped: upload and brushing are the critical paths; the flows listed as not covered are dropped). Detail: Playwright (`npm run e2e`) has 11 tests in 6 files: upload, brushing a scatterplot, linked brushing across two scatterplots, the four 1-D plots (histogram, density, box, violin), guided LDA, the memory check, and the first-render benchmark at 1,000 and 10,000 rows. Not yet covered: tours, export, transformations, and session save/load
- [x] No memory leaks in long-running sessions. Checked by `frontend/e2e/memory.spec.ts` (2026-12-01): 13 cycles of add and remove a scatterplot, with 5 dataset switches, after 3 warm-up cycles; the JS heap after garbage collection stayed at 11.3 MB (limit: 10 MB growth). One run, Chromium only, JS heap only (not DOM nodes or WebGL memory)
- [x] Performance benchmarks meet targets at 1,000 rows (rescoped; the 100k and CI items are dropped). Automated first-render benchmark in `frontend/e2e/bench.spec.ts` (2026-12-01): 181 ms at 1,000 rows (limit 300 ms) and 835 ms at 10,000 rows (limit 1 s); the 10,000-row time is above the 270 to 470 ms from the hand-measured baseline, so it needs a second look. Not yet checked: the 60 fps target at 100,000 rows, or the benchmark running in CI. The benchmark data is not committed (`frontend/e2e/bench-data`, from `scripts/make_bench_csv.py`)

---

### Documentation

**Goal**: Make pgobi usable and maintainable

**Documentation Needed**:
1. **User Guide**: How to use pgobi. Written as `docs/USER_GUIDE.md` (2026-12-01), covering the six topics below; not yet read through against the app by a second person
   - Upload data
   - Create visualizations
   - Use brush tools
   - Apply transformations
   - Run tours
   - Export results

2. **Developer Guide**: How to extend pgobi
   - Architecture overview
   - Adding new visualizations
   - Adding new transformations
   - Backend API reference
   - State management patterns

3. **API Reference**: Backend endpoint documentation
   - OpenAPI/Swagger spec
   - Request/response schemas
   - Error codes

**Implementation**:
```
docs/user-guide.md                            # User documentation
docs/developer-guide.md                       # Developer documentation
docs/api-reference.md                         # API reference
backend/app/main.py                           # OpenAPI docs at /docs
```

**Success Criteria**:
- [ ] User guide covers all features
- [ ] Developer guide explains architecture
- [ ] API reference auto-generated from code
- [ ] README updated with quick start

---

### Deployment

**Goal**: Make pgobi accessible to users

**Deployment Options**:
1. **Static Site + Serverless Functions**:
   - Frontend on Vercel/Netlify
   - Backend on AWS Lambda/Google Cloud Functions
   - SQLite for session storage

2. **Docker Container**:
   - Single container with frontend + backend
   - Easy local deployment
   - Deploy to any cloud provider

3. **Desktop App** (Future):
   - Electron wrapper
   - Offline-first
   - No backend needed for local files

**Success Criteria**:
- [ ] One-click deploy to Vercel/Netlify
- [ ] Docker image builds and runs
- [ ] Environment variables documented
- [ ] CI/CD pipeline set up (GitHub Actions)

---

## Phase 7: Design, Themes & Layout

### Goal

Make pgobi look polished and consistent, and let the user choose how plots look. Phase 7 starts after the features are stable, so styling is not redone as features change.

### Decisions

- **Separate phase:** design work is different from engineering work, and Phase 6 is already large.
- **Theme tokens first:** every plot reads colours, fonts, sizes and spacing from one theme object. No plot hard-codes its own styling. This includes the WebGL renderer from Phase 6, so the refactor should happen at the start of Phase 7 and must cover both renderers.
- **Borrowed themes:** the style presets take ideas from ggplot2 and Plotly templates. Names and values are ours; no code is copied.
- **Review by preview:** before each theme is built, a short preview page shows mock-ups on a sample dataset, so the user can choose a direction without design vocabulary.

### Themes

1. **Scientific** (ggplot2 `theme_bw` / `theme_classic` style): white background, thin axes, light grid, serif-friendly labels, colour-blind-safe palette (Okabe–Ito).
2. **Minimalist** (ggplot2 `theme_minimal` / Plotly `simple_white` style): almost no chrome, faint gridlines, one accent colour.
3. **Executive dashboard** (Plotly `plotly_white` style with bolder titles): large headline numbers, restrained palette, suited to KPI tiles and summary panels.
4. **xkcd** (hand-drawn style): rough lines and a playful font, using a rough-line library such as rough.js. Check the licence of any font before bundling it; xkcd's own font may not be free to redistribute.
5. **Dark** (Plotly `plotly_dark` / ggplot2 `theme_dark` style): moved here from "not yet scheduled".
6. **Default:** the current look, kept as the starting point.

Palette options (for example colour-blind-safe and high-contrast) are chosen separately from the theme, so any palette works with any theme.

### Layout & Polish

- Typography, spacing and a consistent component set. Evaluate a component library (Radix or shadcn/ui) before writing custom controls.
- Responsive layout for smaller screens, building on the react-grid-layout workspace.
- Empty, loading and error states with clear messages.
- Theme picker in the header, saved as a preference and synced across tabs (done in step 4).

### Accessibility

- WCAG 2.2 AA: text and graphic contrast, keyboard use of all controls, focus visibility.
- Colour is never the only way to tell groups apart: shape and fill already encode groups, so check this in every theme.

### Steps

1. ✅ Refactor plots to read a theme object (scatterplot, parallel coordinates, SPLOM, projections, tour, 1-D plots, bar and mosaic plots, correlation matrix), with no visual change. Done 2026-12-06: `frontend/src/lib/theme.ts` holds `Theme` and `DEFAULT_THEME` (colours, categorical palette, font sizes). D3 render functions take an optional `theme` in their config, and components read it through `useTheme()`, which returns `DEFAULT_THEME` until the picker exists. No hard-coded hex colours remain outside `theme.ts`. 342 unit tests pass. Browser-checked on 300 rows: point, outline, brush, category, correlation, box-plot and panel-border colours match the old values exactly; no console errors. Still drawn in `currentColor` rather than from the theme: D3 axis ticks and labels, which follow the page text colour (handle when the Dark theme is built).
2. ✅ Preview page with mock-ups for each theme; user picks the direction. Page built 2026-12-06 at `/?view=themes` (`components/themes/`): six candidates (A Default, B Scientific, C Minimalist, D Executive dashboard, E xkcd, F Dark) drawn by the real scatterplot and parallel-coordinates renderers on the same seeded sample (180 rows, three groups, 11 brushed), with summary tiles and WCAG contrast figures per theme. Presets in `lib/themePresets.ts`; `lib/themePresets.test.ts` checks text contrast (4.5:1), point and group-colour contrast (3:1), and that the brush colour is clearly different from the group colours. The xkcd look uses an SVG wobble filter and system fonts (no font bundled, no rough.js). Screenshot-checked in Edge: no page errors. Known issue in Default (today's look): category10's orange is 2.5:1 on white and matches the brush orange, so brushed rows blend into the second group. The user picked B (Scientific) and F (Dark) on 2026-12-06; C, D and E stay on the preview page only.
3. ✅ Build the chosen themes (Default, Scientific, Dark). Done 2026-12-06: each plot's drawing area takes the theme's background, text colour, font and frame through `plotSurfaceProps(theme)` in `lib/theme.ts`, so D3 axes (drawn in `currentColor`) follow the theme too; a `.plot-surface` CSS rule makes axis text use the theme font. Default paints nothing (`paintsSurface: false`), so it looks exactly as before. Only plot areas are themed; the app's controls stay light.
4. ✅ Theme picker in the header ("Plot theme": Default, Scientific, Dark), saved in localStorage (`pgobi-theme`) and synced across tabs. It is a preference: Reset all and saved sessions leave it alone. Switching theme moves the next brush's colour to the new theme's brush colour unless the user picked their own; existing brushes keep their colours. Browser-checked in Edge on 180 rows (scatterplot, parallel coordinates, correlation matrix, histogram, box plot, SPLOM): all plots repaint, axis text is light on Dark and serif on Scientific, Default's axis ticks are unchanged, the choice survives a reload, no console errors. 381 unit tests pass (3 new: unknown theme id falls back to Default, brush colour follows the theme, Default adds no surface styling).
5. 🏗️ Layout and component polish, responsive pass. Started 2026-12-06 with panel sizing: the scatterplot, parallel coordinates, SPLOM, t-SNE and UMAP measure the room left under their controls (`hooks/usePlotSize.ts`, a ResizeObserver) and draw at that size, redrawing when a panel is resized; below 220×180 px they keep that minimum and the panel scrolls. Sizing maths in `lib/plotSize.ts` (5 tests). Plots with controls above them start in taller panels (6×16 grid units; `defaultPanelSize` in `lib/plotKinds.ts`; the standard layout uses the same height). Browser-checked in Edge on 180 rows: all four panels fit without scrolling at the new default size; a scatterplot dragged larger grew from 567×308 to 869×598, and a rectangle brush in it caught exactly the 58 points of one cluster; no console errors. 386 unit tests pass. Then the tour and 1-D plots: histogram, density and bar chart fill their panel; box and violin plots fill the width and keep one row per column (a `minHeight` sizing option makes the panel scroll rather than squash rows); the grand tour keeps drawing in a fixed 500×500 viewBox and is shown at the size its panel allows, square, with the basis table beside it, so resizing scales the view without restarting the tour. Tour panels start full width (12×20) and its control row wraps. Browser-checked: in default panels the five 1-D plots are 567 px wide with no scrolling; the tour grew from 414 to 734 square on resize, kept moving, and a brush across it caught all 180 points; no console errors. 390 unit tests pass. Sizing finished the same day for the last fixed-size plots: the mosaic plot fills its panel; correlation-matrix cells follow the panel width (24 to 64 px, values printed in cells of 34 px or more, every cell has a hover title with its r); the two PCA charts share the width side by side when each gets 300 px or more and stack at full width otherwise; the tour's index chart stretches to the panel width. Panel bodies reserve scrollbar space so plots sized by width do not re-flow when a scrollbar appears. Sizing helpers `matrixCellSize` and `pcaChartSize` in `lib/plotSize.ts` (2 new tests). Browser-checked: no sideways scrolling in any panel; correlation cells 64 px in a default panel and 35 px when narrowed; PCA charts stacked at 552×380; mosaic 552×230; index chart 1157 px wide in a full-width tour panel; no console errors. 392 unit tests pass. Every plot now fits its panel. Small leftovers: the correlation matrix keeps a fixed 110 px label band above the cells, which looks empty with short column names; stacked PCA charts make the PCA panel scroll. Column lists made collapsible the same day: the dimension checkboxes (parallel coordinates, SPLOM, projections, tour, box, violin, small multiples, correlation) sit behind a one-line summary ("Columns: a, b, c, d +2 more · 6 of 8") with a Choose/Done button; the list starts closed unless no columns are chosen, lays the checkboxes out in a grid when open, and the hidden-columns warning always shows. Browser-checked: closed, parallel coordinates grew from 567×327 to 567×501 and the SPLOM from 324 to 500 square in the default panel; unticking a column redrew the plot and updated the summary; no console errors. 389 unit tests pass (3 new). Still to do: spacing and component consistency, empty/loading/error states, tablet layout.
6. Accessibility audit and fixes.

### Success Criteria

- [x] Every plot reads its styling from the theme object; axes follow it through the painted plot surface
- [x] The chosen themes (Scientific, Dark) plus Default, selectable from the header. Minimalist, Executive dashboard and xkcd were not picked and stay preview-only
- [x] Theme choice persists across reloads and tabs
- [ ] Layout works on a laptop and a tablet-sized screen
- [ ] No WCAG 2.2 AA contrast failures in any theme
- [ ] Browser-checked in every theme with real mouse use

### Critical Files (likely)

```
frontend/src/lib/theme.ts                       # Theme tokens and presets
frontend/src/stores/themeStore.ts               # Selected theme (persisted)
frontend/src/components/common/ThemePicker.tsx  # Header picker
frontend/src/lib/d3/                            # Plot styling reads from the theme
```

---

## Current Next Steps (as of 2026-12-06)

Phase 6 was rescoped: the target dataset size is about 1,000 rows, and the test suite is not to grow further except to guard new code. The 100k-row work, the component-coverage target, more E2E flows and projection caching are dropped or deferred. What is left of Phase 6 is the browser check of loading a session from a file, developer docs and README, and deployment (target not yet chosen). Next is Phase 7, step 1: plots read a theme object, with no visual change.

Earlier status (2026-12-01): Phases 4 and 5 are complete. Phase 6 is in progress: WebGL and session save/load are done; backend coverage is 97%, frontend statement coverage 54%; 11 Playwright E2E tests pass, including the 1-D plots, guided LDA, and a memory check; the user guide is written. Still open: the 70% component-coverage target, the 100k benchmark and CI benchmarking, a second look at the 10k first-render time, more E2E flows, and deployment.

Earlier list (2026-11-30):

Done: brush styles, per-panel axes and dimensions for every plot, the outline fix in every plot, the grand tour's constant pace, and the brush box clearing on release. All of these are manually checked.

Work in this order:

1. ✅ **Phase 4: tour direction control and basis display** for the grand tour (done; browser-checked 2026-11-30).
2. ✅ **Per-panel settings for the projection plots**: PCA, t-SNE, UMAP and the grand tour each keep their own dimensions (checkbox list). Browser-checked on PCA only; t-SNE, UMAP and the grand tour use the same mechanism but are not yet checked in the browser.
3. ✅ **Phase 4: projection method switcher**: a "Projection" panel type picks PCA, t-SNE or UMAP (`lib/projectionMethod.ts`, 4 tests). Browser-checked switching; not yet checked by eye in a projection panel on its own.
4. ✅ **Backlog: Reset All.** A "Reset all" button in the header offers the activity log export, then asks for confirmation. It resets all six saved stores and removes their keys. The uploaded file stays on the server, so reset only forgets it in this browser. Browser-checked (2026-11-30): all six keys cleared, upload screen shown, and a second open tab returned to the upload screen too. 139 frontend tests pass (2 new).
5. Commit each change yourself (one-line message suggested after each change).

## Next Immediate Steps (Post-Planning, historical)

Begin with the remaining **Phase 3 completion** items. Brush persistence and tooltips are done (see above); the SPLOM tooltip wiring is the one loose end from them.

1. ✅ **Brush Persistence** — done
2. ✅ **Tooltips** — done for all three plots

3. **Full Dataset Endpoint** (1-2 hours)
   - Add `GET /api/datasets/{id}/full` endpoint
   - Return all rows, not just preview
   - Test with 10k+ row dataset

4. **Export Visualizations** (2-3 hours)
   - Create `export.ts` utility for PNG/SVG export
   - Add export buttons to each visualization
   - Test exports work correctly

5. **Activity Log UI** (3-4 hours)
   - Create `ActivityLog.tsx` component
   - Display events with timestamps
   - Test log updates in real-time

**Total Estimated Time**: 10-14 hours to complete Phase 3

---

## Key Architectural Decisions

1. **Custom hook + pure functions** for D3 (not single component)
   - Keeps D3 logic testable
   - React controls lifecycle

2. **Brush state in Zustand** (not React state)
   - Enables multi-plot linking
   - Easier to log events

3. **Activity log in localStorage** (not just memory)
   - Survives page reloads
   - Easy JSON export

4. **Separation of concerns**: Three visualization types as separate components
   - Scatterplot, Parallel Coordinates, SPLOM
   - Each with own D3 rendering logic
   - Shared brush state via Zustand

5. **Backend stays minimal until Phase 4**
   - Only CSV parsing and metadata for Phases 1-3
   - Heavy computation (PCA, tours) added in Phase 4
   - Keeps development focused

---

## Backlog

### Activity log size (done)
- Brush events stored their full row lists, so after a 100k-row brush the saved log reached about 6.3 MB in localStorage.
- Done: brush events log only the row count (and the remove flag). The saved log moved to version 2, and a migration strips the row lists from saved events. Browser-checked: a 589 KB version 1 log became 142 bytes. A fresh brush logs no row list (unit-tested; not browser-checked).

Items the user has asked for that are not yet scheduled in a phase.

### Reset All (fresh start)

**Goal:** a way to clear everything the app remembers, so the user can start from a blank state. Today the app keeps the loaded dataset, the page layout, plots, brushes, encodings and the activity log across refreshes. That is useful, but there is no single way to start again.

**Stored in the browser today:** `pgobi-visualization-state`, `pgobi-brushes`, `pgobi-encodings`, `pgobi-dataset`, `pgobi-workspace`, `pgobi_activity_log`.

**Ideas:**
- A "Reset all" button (with a confirmation) that clears all of the above and returns to the upload screen.
- Offer to export the activity log first, since reset removes it.
- Decide whether reset should also delete the uploaded dataset on the backend, or only forget it in the browser.
- Optional narrower resets: clear brushes only, or reset the layout only (brushes already have Reset brushes).

**Success criteria**
- [ ] One action clears every key listed above and the page shows the upload screen after a refresh
- [ ] Asks for confirmation before clearing, and offers the activity log export first
- [ ] Works the same in every open tab of the page

**Critical files (likely):** `frontend/src/components/common/` (new reset control), the stores in `frontend/src/stores/`, `frontend/src/App.tsx`.

## Record-Keeping for Long Gaps

After each phase, update:

### 1. `CLAUDE.md`
Keep its "Current Status" table in line with the Status Overview table above: one row per phase, with its status and, for a phase in progress, what is done and what is left.

### 2. `docs/session-notes.md`
```markdown
## Session N - 2024-11-29

**Completed**: Comprehensive roadmap created (Phases 3-6)
**Next**: Complete Phase 3 (brush persistence, tooltips, full dataset)
**Blockers**: None
**Notes**: Full GGobi feature set now planned and tracked
```

### 3. Git Commits
```bash
git commit -m "docs: Create comprehensive development roadmap

- Detailed Phase 3-6 plans covering full GGobi feature set
- Rigid structure (clear deliverables) + flexible adaptation
- Phase 4: Grand Tour (signature feature)
- Phase 5: 1D plots, transformations, advanced brushing
- Phase 6: Production optimization, testing, deployment

Next session: Complete Phase 3 remaining 20%"
```

---

**Plan Created**: 2024-11-29
**Status**: Phases 1-5 complete; Phase 6 in progress; Phase 7 planned (see Status Overview)
