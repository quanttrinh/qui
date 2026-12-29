import type { MaskitoOptions } from "@maskito/core";

import {
  maskitoChangeEventPlugin,
  maskitoInitialCalibrationPlugin,
  maskitoTransform,
} from "@maskito/core";

import type { InputMask } from "../shared/mixins/masked-input";
import type { TextCase } from "./case";

import { compileMask, extractRawFromMasked } from "./mask";
import { createTextCasePreprocessor } from "./preprocessors";

type MaskPattern = string | MaskitoOptions["mask"];

/** A text mask plus the settings it was built from. */
export interface TextMask extends InputMask {
  readonly pattern?: MaskPattern;
  readonly textCase: TextCase;
}

const PASS_THROUGH_MASK = /^[\s\S]*$/u;
const identity = (value: string): string => value;

/** Builds the text mask, or returns the previous one while its settings are the same. */
export function resolveTextMask(
  previous: TextMask | undefined,
  pattern: MaskPattern | undefined,
  textCase: TextCase,
): TextMask {
  if (previous !== undefined && previous.pattern === pattern && previous.textCase === textCase) {
    return previous;
  }
  let mask: MaskitoOptions["mask"] = PASS_THROUGH_MASK;
  let unmask = identity;
  if (typeof pattern === "string") {
    if (pattern !== "") {
      const compiled = compileMask(pattern);
      ({ mask } = compiled.options);
      unmask = compiled.rawFromMasked;
    }
  } else if (pattern != null) {
    mask = pattern;
    unmask = (value) => extractRawFromMasked(value, pattern);
  }

  const options: MaskitoOptions = {
    mask,
    preprocessors: [createTextCasePreprocessor(textCase)],
    plugins: [maskitoInitialCalibrationPlugin(), maskitoChangeEventPlugin()],
  };
  return {
    pattern,
    textCase,
    options,
    format: (value) => ({ canonical: value, masked: maskitoTransform(value, options) }),
    unmask,
    submit: identity,
  };
}
