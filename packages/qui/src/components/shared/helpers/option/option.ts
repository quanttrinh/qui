import type { VNode } from "@stencil/core";

export interface OptionItem {
  value: string;
  label: string;
  disabled: boolean;
  /** Extra text (synonyms, aliases) used by searchable controls. */
  keywords?: string;
}

/** State passed to a custom option renderer. */
export interface OptionRenderState {
  /** Zero-based index within the rendered list, after any filtering. */
  index: number;
  selected: boolean;
  /** Highlighted by keyboard or pointer. */
  active: boolean;
  disabled: boolean;
}

/** Replaces a row's content, including the selected indicator. Keep it presentational. */
export type OptionRender<TItem extends OptionItem = OptionItem> = (
  item: TItem,
  state: OptionRenderState,
) => VNode | VNode[] | string | null | undefined;

/** Label for a value, falling back to the value itself. */
export function labelForValue(items: readonly OptionItem[], value: string): string {
  return items.find((item) => item.value === value)?.label ?? value;
}
