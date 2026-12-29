/** How `qui-input` normalizes the value's case. */
export type TextCase = "none" | "uppercase" | "lowercase";

/** Case changes can alter the length of Unicode text, so transform the text before a caret too. */
export function applyTextCase(value: string, textCase: TextCase): string {
  if (textCase === "uppercase") {
    return value.toUpperCase();
  }
  if (textCase === "lowercase") {
    return value.toLowerCase();
  }
  return value;
}
