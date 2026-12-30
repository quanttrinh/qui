import type { FormValidity } from "../shared/controllers";
import type { NumberConstraints } from "./number-mask";

import { nativeControlValidity } from "../shared/controllers";

interface PlainNumber {
  readonly constraints: NumberConstraints;
  /** The plain number, or an empty string while it is incomplete, such as "-". */
  readonly value: string;
}

/** Checks a number with an unseen native number input, so the browser words the message. */
export function plainNumberValidity(
  input: HTMLInputElement,
  { constraints: { max, min, step }, value }: PlainNumber,
): FormValidity {
  input.type = "number";
  input.min = String(min ?? "");
  input.max = String(max ?? "");
  input.step = String(step ?? "any");
  input.required = true;
  input.value = value;
  const validity = nativeControlValidity(input, false);
  return value === "" ? { ...validity, flags: { badInput: true } } : validity;
}
