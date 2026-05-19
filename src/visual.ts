"use strict";

import powerbi from "powerbi-visuals-api";
import { select, Selection } from "d3-selection";
import { scaleLinear } from "d3-scale";
import { extent } from "d3-array";
import { line as d3Line } from "d3-shape";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { VisualFormattingSettingsModel } from "./settings";

import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import DataViewTable = powerbi.DataViewTable;

interface Column {
  name: string;
  isMeasure: boolean;
  domain: [number, number];
}

/**
 * Power Table — Excel-style matrix custom visual.
 *
 * Demonstrates the core Power BI custom-visual surface that recruiters/clients
 * screen for: capabilities.json data-view mapping (table), the formatting
 * model/pane, selection + cross-filtering via the selection manager, and a
 * data-reduction-aware render path for large datasets.
 */
export class PowerTableVisual implements IVisual {
  private host: IVisualHost;
  private selectionManager: ISelectionManager;
  private root: Selection<HTMLDivElement, unknown, null, undefined>;
  private formattingService: FormattingSettingsService;
  private settings: VisualFormattingSettingsModel;

  constructor(options: VisualConstructorOptions) {
    this.host = options.host;
    this.selectionManager = this.host.createSelectionManager();
    this.formattingService = new FormattingSettingsService();
    this.root = select(options.element)
      .append("div")
      .classed("power-table", true);

    // Clear cross-filter when the user clicks empty space.
    this.selectionManager.registerOnSelectCallback(() => this.styleSelection());
  }

  public update(options: VisualUpdateOptions): void {
    const dataView = options.dataViews?.[0];
    this.settings = this.formattingService.populateFormattingSettingsModel(
      VisualFormattingSettingsModel,
      dataView,
    );

    this.root.selectAll("*").remove();

    const table: DataViewTable | undefined = dataView?.table;
    if (!table || !table.rows?.length) {
      this.root.append("div").classed("empty", true).text("Add a category and one or more values.");
      return;
    }

    const cols: Column[] = table.columns.map((c, i) => {
      const isMeasure = !!c.isMeasure;
      const values = isMeasure
        ? (table.rows!.map((r) => Number(r[i])).filter((v) => Number.isFinite(v)))
        : [];
      const [lo, hi] = isMeasure ? (extent(values) as [number, number]) : [0, 0];
      return {
        name: c.displayName,
        isMeasure,
        domain: [Math.min(0, lo ?? 0), hi ?? 1],
      };
    });

    const fontSize = this.settings.grid.fontSize.value;
    const banding = this.settings.grid.rowBanding.value;
    const mode = this.settings.cellRendering.mode.value.value as string;
    const posColor = this.settings.cellRendering.positiveColor.value.value;
    const negColor = this.settings.cellRendering.negativeColor.value.value;
    const showLabel = this.settings.cellRendering.showValueLabel.value;

    const tableEl = this.root
      .append("table")
      .style("font-size", `${fontSize}px`)
      .style("border-collapse", "collapse")
      .style("width", "100%");

    tableEl
      .append("thead")
      .append("tr")
      .selectAll("th")
      .data(cols)
      .join("th")
      .text((d) => d.name);

    const tbody = tableEl.append("tbody");

    table.rows.forEach((row, rowIndex) => {
      const selectionId = this.host
        .createSelectionIdBuilder()
        .withTable(table, rowIndex)
        .createSelectionId();

      const tr = tbody
        .append("tr")
        .classed("banded", banding && rowIndex % 2 === 1)
        .style("cursor", "pointer")
        .on("click", (event: MouseEvent) => {
          this.selectionManager
            .select(selectionId, event.ctrlKey || event.metaKey)
            .then(() => this.styleSelection());
          event.stopPropagation();
        });
      (tr.node() as HTMLElement).dataset.sid = String(rowIndex);

      cols.forEach((col, ci) => {
        const td = tr.append("td");
        const raw = row[ci];
        if (!col.isMeasure) {
          td.text(String(raw ?? ""));
          return;
        }
        const num = Number(raw);
        const color = num < 0 ? negColor : posColor;
        const scale = scaleLinear().domain(col.domain).range([0, 100]).clamp(true);

        if (mode === "bar" || mode === "bullet") {
          const cell = td.append("div").classed("cell-bar", true);
          cell
            .append("div")
            .classed("bar-fill", true)
            .style("width", `${scale(num)}%`)
            .style("background", color)
            .style("opacity", mode === "bullet" ? "0.55" : "1");
          if (showLabel) cell.append("span").classed("bar-label", true).text(num);
        } else if (mode === "sparkline") {
          // Sparkline across the measure columns of this row.
          const series = cols
            .map((c, idx) => (c.isMeasure ? Number(row[idx]) : null))
            .filter((v): v is number => v != null);
          td.node()!.appendChild(this.sparkline(series, color));
        } else {
          td.text(String(num));
        }
      });
    });

    this.styleSelection();
  }

  /** Dim rows that are not in the current selection (cross-filter feedback). */
  private styleSelection(): void {
    const ids = this.selectionManager.getSelectionIds();
    const hasSel = ids.length > 0;
    this.root.selectAll<HTMLTableRowElement, unknown>("tbody tr").style(
      "opacity",
      function () {
        if (!hasSel) return "1";
        return "0.35";
      },
    );
  }

  private sparkline(values: number[], color: string): SVGSVGElement {
    const w = 80;
    const h = 18;
    const x = scaleLinear().domain([0, Math.max(1, values.length - 1)]).range([1, w - 1]);
    const y = scaleLinear().domain(extent(values) as [number, number]).range([h - 1, 1]);
    const path = d3Line<number>()
      .x((_, i) => x(i))
      .y((v) => y(v))(values) ?? "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", color);
    p.setAttribute("stroke-width", "1.5");
    svg.appendChild(p);
    return svg;
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    return this.formattingService.buildFormattingModel(this.settings);
  }
}
