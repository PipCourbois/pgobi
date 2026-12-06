# pgobi user guide

pgobi shows multi-dimensional data as linked plots. You upload a CSV, add plots to a page, brush rows in one plot, and watch the same rows light up everywhere else. Everything runs in your browser; the only server work is parsing the file and computing projections (PCA, t-SNE, UMAP).

To run it locally, see the Quick Start in `CLAUDE.md`: start the backend on port 8000 and the frontend on port 5173, then open http://localhost:5173.

## 1. Upload data

- On first load, drop a CSV file on the box, or click it to browse. The limit is 50 MB, and the file must end in `.csv`.
- The page then shows the filename, row and column counts, the number of numeric and categorical columns, and the first and last ten rows.
- A dataset needs at least two numeric columns before plots can show. Text columns are used for colour, shape and category axes.
- **New Dataset** (header) clears the current dataset and returns to the upload box. The uploaded file stays on the server.

## 2. Create visualizations

Plots live on **pages** (tabs under the dataset preview).

- **+ Page**, **Rename** and **Delete page** manage pages. **Open in new tab** opens the current page in its own browser tab.
- Choose a plot kind from the dropdown and press **Add plot**. Each plot is a panel: drag it by its header, and drag its corner to resize.
- **Add standard layout** adds seven plots in one go on an empty page.
- Each panel has its own **Export SVG** and **Export PNG** buttons, and a **Remove** button.

Plot kinds:

| Kind | Shows |
|------|-------|
| Scatterplot | Two columns against each other. Text columns can be used as axes |
| Parallel coordinates | One line per row across many columns |
| Scatterplot matrix (SPLOM) | Every pair of chosen columns |
| PCA, t-SNE, UMAP | A two-dimensional projection of the chosen columns, computed on the server |
| Projection | PCA, t-SNE or UMAP, switched from one dropdown |
| Grand tour | Smoothly changing two-dimensional views of the chosen columns (see section 5) |
| Histogram | Distribution of one column, with an adjustable bin count (3 to 100) |
| Density | Smooth density curve of one column, with a bandwidth factor |
| Box plot | One box per column, on a shared standardized scale |
| Violin plot | A mirrored density per column, with the box and median inside |
| Small multiples | Histograms or density curves for many columns in a grid |
| Correlation matrix | Correlation between chosen columns |
| Bar chart | Counts for one text column |
| Mosaic plot | Counts for two text columns |

Above 10,000 rows, the scatterplot and the grand tour draw with WebGL, which keeps them responsive. The points look the same.

**Unbrushed rows** (the bar at the top of the workspace) sets the **Colour By**, **Size By**, **Shape By** and **Fill By** encodings. They apply to every plot on the workspace.

## 3. Brush rows

Brushing selects rows. The selection is shared: a brush in one plot highlights the same rows in every other plot.

- **Scatterplot brush modes:** Rectangle (drag a box), Lasso (drag freehand and release), Polygon (click to place corners; double-click, click the first corner, or press Enter to close; Escape cancels), and Angle (press at the origin, drag to sweep a wedge, release).
- **Remove** mode subtracts from the current brushes instead of adding to them.
- Histograms, density plots and box plots also brush: drag across the plot.
- **Shift-click** a point in a scatterplot to inspect that row. The inspector shows every column of the row and lets you write a label for it.
- The **New brush style** controls (colour, shape, filled or hollow) set how the next brush looks. The most recent brush wins where brushes overlap.
- **Reset brushes (n)** clears every brush and shows how many rows are brushed.

**Labels:** saved labels show on their points in every plot. **Export labelled CSV** downloads the full dataset with a label column.

## 4. Apply transformations

The **Transformations** panel adds new columns next to the originals; the original columns are always kept.

1. Pick a column.
2. Pick a transformation: log (handles zeros and negatives), square root, inverse (1 / x), standardize (z-score), min-max (0 to 1), rank, or Box-Cox (with λ).
3. Press **Apply**. The new column appears in the axis and dimension pickers.

**Undo last** removes the most recent transformation. Remove any single transformation with its own remove button.

Transformed columns are computed in the browser. Server-computed projections (PCA, t-SNE, UMAP) use only the columns in the uploaded file, so the page notes when a transformed column is left out of them.

## 5. Run tours

The grand tour moves smoothly between two-dimensional views of your chosen columns, so you can see structure from many angles.

- **Play** and **Pause** control the motion. **Speed** sets how fast it moves. **Forward** and **Backward** set the direction.
- **Random** mode moves to random views. **Guided** mode climbs toward views that score well on the chosen index.
- The **Index** dropdown chooses what "well" means:
  - **Holes:** views with an empty centre, where clusters sit apart.
  - **Central mass:** views with points concentrated at the centre.
  - **LDA (by class):** how far the class centres sit apart. Pick the class column in the **Class** dropdown; it lists the text columns.
- **Index value** shows the current score, and a chart shows the last ~75 seconds of it.
- **Save view** keeps the current view. **Show** returns to a saved view and pauses the tour there. **Delete** removes it. A saved view can be shown only while the panel keeps the same columns in the same order.
- **Record path** captures the tour's motion; **Play path** replays it.

Guided moves are a search, not a guarantee: the index usually rises quickly and then levels off at a view that is good for that index, but a different index or a different random start can find different views.

## 6. Export results

- **Export SVG** and **Export PNG** on each plot save the plot as it looks.
- **Export labelled CSV** (labels section) saves the dataset with labels.
- **Export Log** (header) downloads the activity log as JSON: every upload, axis change, encoding change, brush, label and export, with timestamps. It is kept in this browser and can be exported at any time.
- **Save session** downloads the whole workspace (pages, plots, brushes, encodings, transformations, views, labels) as a JSON file. **Load session** restores a saved file; it asks before replacing your current state.
- **Copy share link** puts the session in the link's `#session=` part. Opening that link asks you to confirm, then restores the session. The activity log is not included in share links, and a session that is too large for a link (over 8000 characters) cannot be shared that way; use **Save session** instead.
- **Reset all** clears the dataset, plots, layout, brushes, encodings and the activity log in this browser. The file on the server stays. It offers to export the log first.

## Troubleshooting

- **"Dataset needs at least 2 numeric columns."** Check that your numeric columns are stored as numbers in the CSV, with no units or thousands separators.
- **"Upload failed."** The message under the box shows the server's reason. The file must be a CSV under 50 MB.
- **Plot looks empty.** Check that the plot's axes or dimensions are set. Scatterplots need both an X and a Y axis.
- **Projections (PCA, t-SNE, UMAP) do not include a transformed column.** That is expected: the server only has the uploaded columns.
