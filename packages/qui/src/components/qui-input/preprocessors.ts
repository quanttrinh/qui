import type { MaskitoPreprocessor } from "@maskito/core";

import type { TextCase } from "./case";
import type { NumericOrDecimalFilterOptions } from "./input-filter";

import { applyTextCase } from "./case";
import { appendNumericOrDecimal, filterNumericOrDecimalInput } from "./input-filter";

type ElementState = Parameters<MaskitoPreprocessor>[0]["elementState"];

/**
 * Transforms the value and moves the selection with it. A transform can change
 * the length, so each offset is measured on its transformed prefix.
 */
function transformState(
  { value, selection: [from, to] }: ElementState,
  transform: (value: string) => string,
): ElementState {
  const offset = (index: number): number => transform(value.slice(0, index)).length;
  return { value: transform(value), selection: [offset(from), offset(to)] };
}

/** Normalizes case before the mask sees the value. */
export function createTextCasePreprocessor(textCase: TextCase): MaskitoPreprocessor {
  return ({ elementState, data }) => ({
    elementState: transformState(elementState, (value) => applyTextCase(value, textCase)),
    data,
  });
}

/** Keeps only characters accepted by the numeric or decimal input mode. */
export function createNumericFilterPreprocessor(
  options: NumericOrDecimalFilterOptions,
): MaskitoPreprocessor {
  return ({ elementState, data }) => {
    const state = transformState(elementState, (value) =>
      filterNumericOrDecimalInput(value, options),
    );
    const beforeCaret = state.value.slice(0, state.selection[0]);
    return {
      elementState: state,
      data: appendNumericOrDecimal(beforeCaret, data, options).slice(beforeCaret.length),
    };
  };
}
