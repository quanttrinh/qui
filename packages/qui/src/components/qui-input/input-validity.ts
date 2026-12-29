import type { MaskitoNumberParams } from "@maskito/kit";

import type { FormValidity } from "../shared/controllers";
import type { NumberConstraints } from "./number-mask";

import { nativeControlValidity } from "../shared/controllers";
import { numberValidity } from "./number-mask";

export interface InputValidityOptions {
  readonly element?: HTMLInputElement;
  readonly invalid: boolean;
  readonly numberConstraints?: NumberConstraints;
  /** Maskito number parameters used to parse the masked value. */
  readonly numberParams?: MaskitoNumberParams;
  /** Allows incomplete number values while the user is editing. */
  readonly allowPartialNumber?: boolean;
}

/**
 * Native validity first, then the component's number constraints. Number
 * inputs render as masked text inputs, so the browser cannot check their
 * range or step itself.
 */
export function resolveInputValidity({
  element,
  invalid,
  numberConstraints,
  numberParams = {},
  allowPartialNumber = false,
}: InputValidityOptions): FormValidity {
  if (
    element === undefined ||
    invalid ||
    !element.validity.valid ||
    numberConstraints === undefined
  ) {
    return nativeControlValidity(element, invalid);
  }
  const number = numberValidity(element.value, numberConstraints, numberParams, {
    allowPartial: allowPartialNumber,
  });
  return Object.values(number.flags).includes(true)
    ? { flags: number.flags, message: number.message, element }
    : { flags: {} };
}
