export interface OptionItem {
  value: string;
  label: string;
  disabled: boolean;
  /** Extra text (synonyms, aliases) used by searchable controls. */
  keywords?: string;
}

/** A rendered option, and the slot that replaces its label. */
export interface OptionRow {
  slot: string;
  item: OptionItem;
  selected: boolean;
}

/** Whether both lists show the same content. Items compare by field, so equal copies match. */
export function sameRows(a: readonly OptionRow[], b: readonly OptionRow[]): boolean {
  return (
    a.length === b.length &&
    a.every((row, index) => {
      const other = b[index];
      return row.selected === other.selected && sameItem(row.item, other.item);
    })
  );
}

function sameItem(a: OptionItem, b: OptionItem): boolean {
  const fields = Object.entries(a);
  const others = new Map<string, unknown>(Object.entries(b));
  return (
    fields.length === others.size &&
    fields.every(([key, value]) => others.has(key) && Object.is(value, others.get(key)))
  );
}

/** Label for a value, falling back to the value itself. */
export function labelForValue(items: readonly OptionItem[], value: string): string {
  return items.find((item) => item.value === value)?.label ?? value;
}
