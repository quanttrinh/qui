/** Options shared by the numeric and decimal input filters. */
export interface NumericOrDecimalFilterOptions {
  readonly allowNegative: boolean;
  readonly mode: "numeric" | "decimal";
}

/** Appends the characters of `chars` that keep `accepted` a valid partial number. */
export function appendNumericOrDecimal(
  accepted: string,
  chars: string,
  { allowNegative, mode }: NumericOrDecimalFilterOptions,
): string {
  let result = accepted;
  for (const char of chars) {
    if (/\d/u.test(char) || (char === "-" && allowNegative && result === "")) {
      result += char;
    } else if (mode === "decimal" && (char === "." || char === ",") && !/[.,]$/u.test(result)) {
      result += result === "-" ? `0${char}` : char;
    }
  }
  return result;
}

/** Filters a raw value for numeric or decimal input modes and drops leading zeros. */
export function filterNumericOrDecimalInput(
  raw: string,
  options: NumericOrDecimalFilterOptions,
): string {
  return appendNumericOrDecimal("", raw, options).replace(/^(-?)0+(?=\d)/u, "$1");
}
