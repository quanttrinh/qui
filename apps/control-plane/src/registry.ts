/** Component inventory for the control plane (skeleton). */
export interface ComponentRecord {
  tag: string;
  module: string;
  category: "form" | "layout" | "display" | "feedback";
}

const entries: [tag: string, category: ComponentRecord["category"]][] = [
  ["qui-button", "display"],
  ["qui-card", "layout"],
  ["qui-checkbox", "form"],
  ["qui-switch", "form"],
  ["qui-input", "form"],
  ["qui-number-input", "form"],
  ["qui-date-picker", "form"],
  ["qui-textarea", "form"],
  ["qui-select", "form"],
  ["qui-combobox", "form"],
  ["qui-radio", "form"],
  ["qui-radio-group", "form"],
  ["qui-field", "layout"],
  ["qui-field-label", "layout"],
  ["qui-field-helper-text", "layout"],
  ["qui-field-error-text", "layout"],
  ["qui-field-required-indicator", "layout"],
  ["qui-icon", "display"],
  ["qui-dialog", "feedback"],
  ["qui-popover", "feedback"],
  ["qui-tabs", "display"],
  ["qui-accordion", "display"],
];

const records: ComponentRecord[] = entries.map(([tag, category]) => ({
  tag,
  module: `./${tag}.js`,
  category,
}));

export function listComponents(): ComponentRecord[] {
  return records;
}

export function findComponent(tag: string): ComponentRecord | undefined {
  return records.find((record) => record.tag === tag);
}
