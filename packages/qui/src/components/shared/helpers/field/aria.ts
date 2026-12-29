import type { FieldApi } from "./context";

import { setAriaDescribedBy, setAriaErrorMessage, setAriaLabelledBy } from "../aria/aria";

interface FieldAriaOptions {
  /** Elements in the control's own shadow root, e.g. an internal label or counter. */
  labelledBy?: readonly Element[];
  describedBy?: readonly Element[];
}

/** Points the control's focusable element at the field's label and text parts. */
export function applyFieldAria(
  control: HTMLElement | undefined,
  field: FieldApi | undefined,
  { labelledBy = [], describedBy = [] }: FieldAriaOptions = {},
): void {
  if (control === undefined) {
    return;
  }
  const [label] = field?.parts("label") ?? [];
  setAriaLabelledBy(control, label === undefined ? labelledBy : [label, ...labelledBy]);
  setAriaDescribedBy(control, [...(field?.parts("helper-text") ?? []), ...describedBy]);
  setAriaErrorMessage(control, field?.parts("error-text") ?? []);
}
