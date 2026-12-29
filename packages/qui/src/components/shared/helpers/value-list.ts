/** The values in a prop that takes one value, e.g. from an attribute, or an array. */
export function valueList(value: string | string[] | null | undefined): string[] | undefined {
  if (typeof value === "string") {
    return value === "" ? [] : [value];
  }
  return value ?? undefined;
}
