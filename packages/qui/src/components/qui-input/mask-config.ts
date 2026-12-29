import type { MaskitoOptions, MaskitoPreprocessor } from "@maskito/core";

import {
  maskitoChangeEventPlugin,
  maskitoInitialCalibrationPlugin,
  maskitoTransform,
} from "@maskito/core";

import type { InputMask } from "../shared/mixins/masked-input";
import type { TextCase } from "./case";

import { filterNumericOrDecimalInput } from "./input-filter";
import { compileMask, extractRawFromMasked } from "./mask";
import { createNumericFilterPreprocessor, createTextCasePreprocessor } from "./preprocessors";

/** A text mask plus the settings it was built from. */
export interface TextMask extends InputMask {
  readonly key: string;
  /** Native mask reference used to invalidate the cache. */
  readonly sourceMask?: MaskitoOptions["mask"];
}

/** The component state that affects the mask. */
interface TextMaskSettings {
  readonly mask?: string;
  readonly maskExpression?: MaskitoOptions["mask"];
  readonly textCase: TextCase;
  /** Numeric filtering; ignored when a mask is set. */
  readonly filterMode?: "numeric" | "decimal";
  readonly allowNegative: boolean;
}

const PASS_THROUGH_MASK = /^[\s\S]*$/u;
const identity = (value: string): string => value;

function createTextMask(settings: TextMaskSettings): InputMask {
  const { allowNegative, filterMode, mask, maskExpression, textCase } = settings;
  const preprocessors: MaskitoPreprocessor[] = [createTextCasePreprocessor(textCase)];
  let expression: MaskitoOptions["mask"] = PASS_THROUGH_MASK;
  let unmask = identity;
  let filter = identity;

  if (maskExpression !== undefined) {
    expression = maskExpression;
    unmask = (value) => extractRawFromMasked(value, maskExpression);
  } else if (mask !== undefined && mask.length > 0) {
    const compiled = compileMask(mask);
    expression = compiled.options.mask;
    unmask = compiled.rawFromMasked;
  } else if (filterMode !== undefined) {
    const options = { allowNegative, mode: filterMode };
    preprocessors.push(createNumericFilterPreprocessor(options));
    filter = (value) => filterNumericOrDecimalInput(value, options);
  }

  const options: MaskitoOptions = {
    mask: expression,
    preprocessors,
    plugins: [maskitoInitialCalibrationPlugin(), maskitoChangeEventPlugin()],
  };
  return {
    options,
    format: (value) => {
      const canonical = filter(value);
      return { canonical, masked: maskitoTransform(canonical, options) };
    },
    unmask,
    submit: identity,
  };
}

/** Builds the text mask, or returns the previous one while its settings are the same. */
export function resolveTextMask(
  previous: TextMask | undefined,
  settings: TextMaskSettings,
): TextMask {
  const { allowNegative, filterMode, mask, maskExpression, textCase } = settings;
  const key = JSON.stringify([mask, textCase, filterMode, allowNegative]);
  if (previous?.key === key && previous.sourceMask === maskExpression) {
    return previous;
  }
  return { key, sourceMask: maskExpression, ...createTextMask(settings) };
}
