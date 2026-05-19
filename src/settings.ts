import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsModel = formattingSettings.Model;

/** "Cell rendering" card — controls the in-cell visual + colours. */
class CellRenderingCard extends FormattingSettingsCard {
  name = "cellRendering";
  displayName = "Cell rendering";

  mode = new formattingSettings.ItemDropdown({
    name: "mode",
    displayName: "In-cell visual",
    items: [
      { value: "value", displayName: "Value only" },
      { value: "bar", displayName: "Data bar" },
      { value: "bullet", displayName: "Bullet" },
      { value: "sparkline", displayName: "Sparkline" },
    ],
    value: { value: "bar", displayName: "Data bar" },
  });

  positiveColor = new formattingSettings.ColorPicker({
    name: "positiveColor",
    displayName: "Positive color",
    value: { value: "#2563eb" },
  });

  negativeColor = new formattingSettings.ColorPicker({
    name: "negativeColor",
    displayName: "Negative color",
    value: { value: "#dc2626" },
  });

  showValueLabel = new formattingSettings.ToggleSwitch({
    name: "showValueLabel",
    displayName: "Show value label",
    value: true,
  });

  slices = [this.mode, this.positiveColor, this.negativeColor, this.showValueLabel];
}

/** "Grid" card — table chrome. */
class GridCard extends FormattingSettingsCard {
  name = "grid";
  displayName = "Grid";

  rowBanding = new formattingSettings.ToggleSwitch({
    name: "rowBanding",
    displayName: "Row banding",
    value: true,
  });

  fontSize = new formattingSettings.NumUpDown({
    name: "fontSize",
    displayName: "Text size",
    value: 12,
  });

  slices = [this.rowBanding, this.fontSize];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
  cellRendering = new CellRenderingCard();
  grid = new GridCard();
  cards = [this.cellRendering, this.grid];
}
