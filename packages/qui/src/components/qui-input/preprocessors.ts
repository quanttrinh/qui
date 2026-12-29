import type { MaskitoPreprocessor } from "@maskito/core";

import type { TextCase } from "./case";

import { applyTextCase } from "./case";

type ElementState = Parameters<MaskitoPreprocessor>[0]["elementState"];

/** Transforms the value and moves the selection with it, as a transform can change the length. */
function transformState(
  { value, selection: [from, to] }: ElementState,
  transform: (value: string) => string,
): ElementState {
  const offset = (index: number): number => transform(value.slice(0, index)).length;
  return { value: transform(value), selection: [offset(from), offset(to)] };
}

export function createTextCasePreprocessor(textCase: TextCase): MaskitoPreprocessor {
  return ({ elementState, data }) => ({
    elementState: transformState(elementState, (value) => applyTextCase(value, textCase)),
    data,
  });
}
