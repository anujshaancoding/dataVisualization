# Power Table — Power BI Custom Visual

Project 1 — the highest-leverage portfolio piece. An **Excel-style matrix**
custom visual that renders **in-cell data bars, bullets and sparklines**, with
selection / cross-filtering and a full formatting pane. This is a distinctive
visual (hard to find on AppSource) and a near-exact replica of real
custom-visual work.

## What it demonstrates (maps directly to job requirements)

- **`capabilities.json`** — table data-view mapping, `category` (Grouping) +
  `values` (Measure) roles, a 30k-row data-reduction window, `supportsHighlight`,
  keyboard focus, sorting.
- **Formatting model / pane** — typed cards via
  `powerbi-visuals-utils-formattingmodel` (in-cell visual mode, positive/negative
  colours, value labels, row banding, text size).
- **Selection & cross-filtering** — `createSelectionManager` +
  `createSelectionIdBuilder().withTable(...)`, ctrl-multi-select, dim-on-select
  feedback, clear-on-blank-click.
- **Rendering** — D3 (`d3-scale`, `d3-shape`) for bar widths and sparkline
  paths; sticky header; large-dataset-aware path.

## Develop / package

> Requires the Power BI Visuals Tools: `npm i -g powerbi-visuals-tools`
> and a one-time `pbiviz --install-cert`.

```bash
cd powerbi-power-table
npm install
npm run start      # live dev server, debug in Power BI Service
npm run package    # → dist/*.pbiviz  (drag into Power BI Desktop)
```

## Roadmap to "certified"

1. Tooltips + sort-on-header.
2. Conditional formatting rules (data-bar by measure, icon sets).
3. Run the AppSource submission checklist; submit for Microsoft certification.
   *"Certified, publicly listed visual"* is the single strongest resume line in
   this niche.
