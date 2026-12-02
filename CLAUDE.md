# pgobi - Modern GGobi Clone

**Multi-dimensional data visualization for exploring high-dimensional datasets**

A web-based reimplementation of [GGobi](http://ggobi.org/), the classic interactive data visualization tool, using modern web technologies.

---

## Quick Start

### First Time Setup

```bash
# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install
```

### Development Server

```bash
# Terminal 1: Start Python backend
cd backend
source venv/bin/activate  # Windows: venv\Scripts\activate
uvicorn main:app --reload
# Backend API: http://localhost:8000

# Terminal 2: Start React frontend
cd frontend
npm run dev
# Frontend UI: http://localhost:5173
```

---

## Current Status

**Phase**: ✅ **PHASES 1–3 COMPLETE** + **PHASE 4 NEARLY COMPLETE** + **PHASE 5 NEARLY COMPLETE** (Phase 6 planned)

| Phase | Status | Progress |
|-------|--------|----------|
| Phase 1: Foundation & MVP | ✅ Complete | 100% |
| Phase 2: Basic Scatterplot | ✅ Complete | 100% |
| Phase 3: Linked Visualizations | ✅ Complete | 100% |
| Phase 4: Projection & Tour Tools | 🏗️ In Progress | Grand tour, PCA, t-SNE, UMAP, brushing done; guided tours to do |
| Workspace: pages & free-form panels | 🏗️ In Progress | Tabs, drag/resize, per-tab pages, cross-tab sync done; per-panel settings to do |
| Phase 5: Advanced Features | 🏗️ Nearly complete | Transformations, point labels, categorical axes, bar and mosaic plots, angle brush, correlations, 1-D plots. Left: confirm every 1-D plot type on screen |
| Phase 6: Production & Polish | ⏳ Planned | 0% (performance, sessions, testing, docs, deployment) |
| Phase 7: Design, Themes & Layout | ⏳ Planned | 0% (theme tokens, Scientific / Minimalist / Executive / xkcd / Dark themes, layout, accessibility) |

**Last Updated**: 2026-12-01 (full roadmap: `docs/ROADMAP.md`)

### Recently Completed (Session 2024-11-29)
- ✅ **Parallel Coordinates visualization** - Multi-dimensional plotting
- ✅ **SPLOM (Scatterplot Matrix)** - Grid of pairwise scatterplots
- ✅ **Linked brushing** - Selection syncs across all three visualizations
- ✅ **Per-cell brushing in SPLOM** - Independent brush per scatterplot cell
- ✅ **Dimension selection controls** - Choose which columns to visualize
- ✅ **Color and size encoding** - Applied across all visualizations
- ✅ **Activity log export** - Download interaction history as JSON
- ✅ **Clear dataset functionality** - Reset and load new data

### Phase 1 Complete Features
- ✅ Backend FastAPI with CSV upload endpoint
- ✅ Frontend React + TypeScript + Vite setup
- ✅ File upload component with drag-drop
- ✅ Dataset preview (first 10 + last 10 rows)
- ✅ Metadata display (row/column counts, data types)
- ✅ State management with Zustand (3 stores)
- ✅ Activity logging to localStorage

### Phase 2 Complete Features
- ✅ 2D scatterplot with D3.js
- ✅ Dynamic axis selection (X/Y controls)
- ✅ Rectangular brush selection
- ✅ Point highlighting (selected vs normal)
- ✅ Zoom and pan capabilities
- ✅ Responsive SVG rendering

### Phase 3 Current Features
- ✅ **Scatterplot** - 2D projection with brushing
- ✅ **Parallel Coordinates** - Multi-axis visualization with per-dimension brushing
- ✅ **SPLOM** - Scatterplot matrix showing all pairwise relationships
- ✅ **Linked brushing** - Selection propagates across all visualizations
- ✅ **Shared color/size encoding** - Consistent visual encoding
- ✅ **Brush persistence** - Brush state survives page reload (Zustand persist)
- ✅ **Tooltips** - All three plots (hover hit-tested from the brush overlay)
- ⏳ **Additional plot types** - Histograms, density plots (future)
- ⏳ **Plot linking controls** - Toggle linking on/off (future)

### Next Tasks (Complete Phase 3)
- [ ] Add histograms for univariate distributions
- [ ] Add 1D density plots
- [ ] Add linking toggle controls (enable/disable linked brushing)
- [ ] Add plot export functionality (PNG/SVG download)
- [ ] Performance optimization for large datasets (>10k points)
- [ ] Write tests for visualization components
- [ ] UI polish and responsive layout improvements

---

## Architecture

### Tech Stack

**Backend**:
- Python 3.11+
- FastAPI (API server)
- Pandas (data manipulation)
- NumPy (numerical computing)
- scikit-learn (PCA, projections)

**Frontend**:
- TypeScript
- React 18
- Vite (build tool)
- D3.js v7 (custom visualizations)
- Plotly.js (standard charts)
- Zustand (state management)
- Tailwind CSS (styling)

### Project Structure

```
pgobi/
├── backend/              # Python FastAPI server
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/   # API endpoints
│   │   ├── core/         # Config, models
│   │   └── services/     # Business logic
│   ├── main.py           # FastAPI app entry
│   └── requirements.txt
├── frontend/             # React TypeScript app
│   ├── src/
│   │   ├── components/   # React components
│   │   │   ├── plots/    # Visualization components
│   │   │   ├── controls/ # UI controls
│   │   │   └── layout/   # Layout components
│   │   ├── stores/       # Zustand state stores
│   │   ├── lib/          # Utilities, API client
│   │   └── hooks/        # Custom React hooks
│   ├── package.json
│   └── vite.config.ts
├── docs/                 # Documentation
│   ├── session-notes.md  # Session log
│   └── architecture.md   # Design decisions
├── CLAUDE.md             # This file
└── README.md             # User-facing readme
```

---

## Key Features

### Core GGobi Features (Implemented)
- ✅ **CSV data import** - Full backend pipeline with Pandas
- ✅ **2D scatterplots** - D3.js with zoom/pan/brush
- ✅ **Brushing** - Rectangular selection with highlighting
- ✅ **Parallel coordinates plots** - Multi-dimensional visualization
- ✅ **Scatterplot matrices (SPLOM)** - Grid of pairwise plots
- ✅ **Linked brushing** - Selection syncs across all visualizations
- ✅ **Color and size encoding** - Categorical and numeric mappings
- ✅ Grand tour (automated projection exploration, MVP) - Phase 4
- ✅ PCA, t-SNE and UMAP projections - Phase 4
- ✅ Brushing shared across every plot, including projections
- ✅ Workspace: pages and free-form panels, saved layout, one browser tab per page with cross-tab sync

### Modern Additions (Implemented)
- ✅ **Web-based** - No installation required, runs in browser
- ✅ **Responsive UI** - Tailwind CSS styling
- ✅ **Activity logging** - Track user interactions, export as JSON
- ✅ Export visualizations (SVG and PNG)
- ✅ Labelled CSV export and point labels - Phase 5
- ⏳ Session save/load - _Planned Phase 6_
- ⏳ WebGL rendering for large datasets - _Planned Phase 6_
- ⏳ Themes (Scientific, Minimalist, Executive dashboard, xkcd, Dark) and layout polish - _Planned Phase 7_

---

## ECC Tooling

This project uses the Everything Claude Code (ECC) rule set. The rules are installed globally at `~/.claude/rules/ecc/`, and `ecc-install.json` at the repo root records which sets apply: `common`, `typescript`, `react`, `python`, `web`.

**Use these ECC agents for this project** (names as the session lists them):
- `planner` - before any new phase or multi-file feature (e.g. Phase 4 projections)
- `architect` - architectural decisions (state stores, D3/React boundaries, backend services)
- `tdd-guide` - new features and bug fixes: write the test first
- `code-reviewer` - after writing or modifying code, before committing
- `typescript-reviewer` and `react-reviewer` - frontend changes in `frontend/src`
- `python-reviewer` - backend changes in `backend/`
- `security-reviewer` - file upload parsing and any API endpoint changes
- `build-error-resolver` - when `npm run build` or `tsc` fails
- `e2e-runner` - critical flows (upload CSV, scatterplot brushing, linked brushing)
- `refactor-cleaner` and `doc-updater` - cleanup and doc upkeep

**Standards that apply:** immutable updates (no in-place mutation of Zustand state), functions under 50 lines, files under 800 lines, explicit error handling, no `console.log` left in code, and 80% test coverage on new code.

---

## Development Workflow

### Build Commands

```bash
# Backend
cd backend
source venv/bin/activate
python -m pytest                    # Run tests
uvicorn main:app --reload           # Dev server

# Frontend
cd frontend
npm run dev                         # Dev server
npm run build                       # Production build
npm run test                        # Run tests
npm run lint                        # ESLint
npm run type-check                  # TypeScript check
```

### Testing

```bash
# Backend tests
cd backend
pytest tests/

# Frontend tests
cd frontend
npm test
```

---

## Session Continuity

### Starting a New Session

When resuming work after a break:

1. **Check project status**:
   ```bash
   git log -3                    # See recent commits
   cat CLAUDE.md                 # Current status
   cat docs/session-notes.md     # Detailed log
   ```

2. **Say to Claude**: _"Continuing pgobi project - what's our status?"_

3. **Review current phase** (see status table above)

4. **Start development servers** (see Quick Start)

### Ending a Session

Before stopping work:

1. **Update `CLAUDE.md`**:
   - Change phase status (✅/🏗️/⏳)
   - Update progress percentage
   - Add current tasks to list

2. **Add session note** to `docs/session-notes.md`

3. **Commit your work**:
   ```bash
   git add .
   git commit -m "feat: [what you completed]

   - Bullet points of changes
   - What's working
   - What's next

   Next session: [clear next step]"
   ```

4. **Optional**: Use `/ck save` if Context Keeper is available

---

## Next Steps

**Immediate (see `docs/ROADMAP.md`, "Current Next Steps")**:
1. Browser-check brush styles: overlapping brushes, Reset brushes, and brushing across tabs (`docs/ROADMAP.md`, Brush Styles step 4)
2. Per-panel settings: each scatterplot gets its own X/Y axes; parallel coordinates and SPLOM save their column choices per panel (`frontend/src/components/workspace/PanelCard.tsx`, `lib/workspace.ts`)
3. Commit the brush-style and outline changes (not yet committed)

**Phase 4: Projection & Tour Tools**:
- Grand tour: smooth the motion (frame timing, lighter drawing), direction control, show the current basis, 100+ dimension check
- Guided tours (holes, central mass, LDA)
- Projection method switcher (one panel, pick PCA, t-SNE or UMAP)
- Tour path recording/playback

**Phase 5: Advanced Features** (nearly complete, see `docs/ROADMAP.md`):
- Confirm every 1-D plot type on screen (histogram, density, box, violin)

**Phase 6: Production & Polish** (planned, see `docs/ROADMAP.md` for the full step list):
- Performance: WebGL rendering for 100k+ points, sampling, cached projections
- Data persistence: session save/load to file, shareable links
- Testing and QA: backend and frontend coverage targets, E2E, performance tests
- Documentation: user guide, developer guide, API reference, README
- Deployment: one-click deploy or Docker, environment variables, CI/CD

**Phase 7: Design, Themes & Layout** (planned, see `docs/ROADMAP.md`):
- Theme tokens: every plot reads styling from one theme object (do this first, covering WebGL too)
- Themes: Scientific, Minimalist, Executive dashboard, xkcd, Dark, plus Default; preview page before each one
- Layout and component polish, responsive pass, theme picker in the header
- WCAG 2.2 AA accessibility audit

---

## References

- **Original GGobi**: http://ggobi.org/
- **GGobi GitHub**: https://github.com/ggobi/ggobi
- **GGobi Documentation**: http://ggobi.org/docs/manual.pdf

---

## Notes

- **Local-first design**: Works offline, no auth required
- **Cloud-ready**: Architecture supports future multi-user deployment
- **Session-based**: Multiple session development expected
- **Git-driven**: Manual commits for full control

---

**Project Start Date**: 2024-10-09
**Current Session**: Session 1
**Total Sessions**: 1
