# pgobi - Modern GGobi Clone

Web-based multi-dimensional data visualization, reimplementing [GGobi](http://ggobi.org/) with modern tools.

---

## Quick Start

```bash
# Backend (Terminal 1): http://localhost:8000
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend (Terminal 2): http://localhost:5173
cd frontend
npm install
npm run dev
```

---

## Current Status

**Last Updated**: 2026-12-01. Full detail, success criteria and browser-check notes are in `docs/ROADMAP.md`.

| Phase | Status |
|-------|--------|
| 1. Foundation (upload, preview, metadata, stores) | ✅ Complete |
| 2. Basic scatterplot with brushing | ✅ Complete |
| 3. Linked visualizations (parallel coordinates, SPLOM, 1-D plots, tooltips, export, activity log) | ✅ Complete |
| 4. Projection & tour tools (grand tour, PCA, t-SNE, UMAP, guided tours, workspace) | ✅ Complete. Guided convergence simulated; guided LDA checked on screen |
| 5. Advanced features (transforms, brush modes, labels, categorical plots, correlations) | ✅ Complete. 1-D plots checked on screen by Playwright |
| 6. Production & polish (WebGL, sessions, testing, docs, deployment) | 🏗️ In progress. Rescoped 2026-12-06 to ~1,000-row datasets and no further test expansion. Done: WebGL, sessions, testing (backend 97%, 11 Playwright E2E tests), user guide. Left: browser check of session load from file, developer docs and README, deployment |
| 7. Design, themes & layout | 🏗️ In progress. Steps 1-4 done: plots read `lib/theme.ts`; preview page at `/?view=themes`; Scientific and Dark built and chosen from the header "Plot theme" picker (saved, synced across tabs). Step 5 started: point plots fit their panel (`hooks/usePlotSize.ts`) |

---

## Architecture

- **Backend**: Python 3.11+, FastAPI, Pandas, NumPy, scikit-learn, umap-learn. Serves CSV upload, metadata, preview and full rows, and server-side PCA, t-SNE and UMAP.
- **Frontend**: TypeScript, React 18, Vite, D3.js v7 (custom plots), Zustand (state, persisted to localStorage), Tailwind CSS, react-grid-layout (workspace panels).
- **Plot maths and transforms run in the browser** (`frontend/src/lib/`); projections run on the backend.

### Layout

```
backend/app/        api/routes/, core/, services/
frontend/src/
  components/       visualizations/, workspace/, transforms/, labels/
  stores/           Zustand stores
  lib/              pure logic (+ lib/d3/ for D3 rendering), with Vitest tests
  hooks/            usePlotRows, useFullRows, column hooks
```

Each D3 plot keeps its rendering logic in a pure function and the React component handles lifecycle, so the logic stays testable.

---

## ECC Tooling

Rules live in `~/.claude/rules/ecc/`; `ecc-install.json` at the repo root lists the active sets (`common`, `typescript`, `react`, `python`, `web`).

Agents to use here:
- `planner` before a new phase or multi-file feature
- `architect` for state-store and D3/React boundary decisions
- `tdd-guide` for new features and bug fixes (test first)
- `code-reviewer` after changes, `typescript-reviewer` and `react-reviewer` for `frontend/src`, `python-reviewer` for `backend/`
- `security-reviewer` for file upload parsing and API endpoint changes
- `build-error-resolver` when `npm run build` or `tsc` fails
- `e2e-runner` for critical flows (upload, brushing, linked brushing)

**Standards:** immutable updates (no in-place mutation of Zustand state), functions under 50 lines, files under 800 lines, explicit error handling, no `console.log` left behind, tests for new logic where they guard real behaviour (no coverage targets).

---

## Commands

```bash
# Backend
cd backend && source venv/bin/activate
python -m pytest

# Frontend
cd frontend
npm run dev          # dev server
npm test             # Vitest
npm run type-check   # TypeScript
npm run build        # production build
```

`npm run lint` currently fails: the repo has no ESLint config.

---

## Working Conventions

- The user commits their own changes. After a change, suggest a one-line commit message.
- Update `docs/ROADMAP.md` (the detailed source) when a phase or criterion changes, then keep this file's status table in line with it.
- Browser-check any change that the preview can show before reporting it done.

---

## Next Steps

1. Phase 7 (themes and layout), per `docs/ROADMAP.md`: themes are done (Default, Scientific, Dark, picked from the header; plots read the theme through `hooks/useTheme.ts`, and `plotSurfaceProps` paints each plot area). Step 5 (layout polish) is under way: point plots and projections fit their panel, and column lists collapse to a one-line summary; next are sizing the tour and 1-D plots, spacing and component consistency, then the accessibility audit.
2. What is left of Phase 6: browser check of loading a session from a file, developer docs and README, deployment (target not yet chosen).

Scope: design for datasets of about 1,000 rows; 10k+ is best effort. Don't grow the test suite beyond tests that guard new code.

---

## Notes

- Local-first: works offline, no auth. Cloud-ready architecture for later multi-user use.
- References: [GGobi](http://ggobi.org/), [GGobi GitHub](https://github.com/ggobi/ggobi), [GGobi manual](http://ggobi.org/docs/manual.pdf)
