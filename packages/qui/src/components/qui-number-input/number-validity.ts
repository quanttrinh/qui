import type { MaskitoNumberParams } from "@maskito/kit";

import type { FormValidity } from "../shared/controllers";
import type { NumberConstraints } from "./number-mask";

import { nativeControlValidity } from "../shared/controllers";
import { numberValidity } from "./number-mask";

interface NumberInputValidityOptions {
  readonly invalid: boolean;
  readonly constraints: NumberConstraints;
  readonly params: MaskitoNumberParams;
  /** Allows incomplete values such as "-" while the user is editing. */
  readonly allowPartial: boolean;
}

/**
 * Native validity first, then the number constraints. The control is a masked
 * text input, so the browser cannot check range or step itself.
 */
export function numberInputValidity(
  element: HTMLInputElement | undefined,
  { allowPartial, constraints, invalid, params }: NumberInputValidityOptions,
): FormValidity {
  if (element === undefined || invalid || !element.validity.valid) {
    return nativeControlValidity(element, invalid);
  }
  const { flags, message } = numberValidity(element.value, constraints, params, { allowPartial });
  return Object.values(flags).includes(true) ? { flags, message, element } : { flags: {} };
}
