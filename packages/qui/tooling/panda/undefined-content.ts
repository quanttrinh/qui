/**
 * Components whose slotted content must not take up space before they are
 * defined, such as closed dialogs and inactive tab panels. Stencil already
 * makes every undefined component invisible, but that keeps its layout box.
 */
export const UNDEFINED_CONTENT_TAGS = [
  "qui-accordion-content",
  "qui-combobox",
  "qui-dialog-content",
  "qui-popover",
  "qui-select",
  "qui-tab-panel",
];

/** Keeps server-rendered hosts visible through Stencil's `hydrated` marker. */
export const undefinedContentSelector = `:where(${UNDEFINED_CONTENT_TAGS.join(", ")}):not(:defined):not(.hydrated)`;
