import { describe, expect, it } from "vitest";

import type { FieldApi, FieldPart } from "./context";

import { createReflectionElement, fakeTarget } from "../../../../../tests/test-utils/fake-aria";
import { applyFieldAria } from "./aria";

function createControl(supported: boolean) {
  return createReflectionElement(supported, [
    "ariaDescribedByElements",
    "ariaErrorMessageElements",
    "ariaLabelledByElements",
  ]);
}

function createField(
  label?: HTMLElement,
  helpers: HTMLElement[] = [],
  errors: HTMLElement[] = [],
): FieldApi {
  const parts = {
    label: label === undefined ? [] : [label],
    "helper-text": helpers,
    "error-text": errors,
  };
  return { parts: (part: FieldPart) => parts[part] } as unknown as FieldApi;
}

describe("applyFieldAria", () => {
  it("targets field host elements on the control", () => {
    const control = createControl(true);
    const label = fakeTarget("label");
    const helper = fakeTarget("helper");
    const error = fakeTarget("error");
    const counter = fakeTarget("counter");

    applyFieldAria(control, createField(label, [helper], [error]), {
      describedBy: [counter],
    });

    expect(control.ariaLabelledByElements).toEqual([label]);
    expect(control.ariaDescribedByElements).toEqual([helper, counter]);
    expect(control.ariaErrorMessageElements).toEqual([error]);
  });

  it("keeps internal elements when the control has no field", () => {
    const control = createControl(true);
    const internalLabel = fakeTarget("internal-label");
    const counter = fakeTarget("counter");

    applyFieldAria(control, undefined, {
      labelledBy: [internalLabel],
      describedBy: [counter],
    });

    expect(control.ariaLabelledByElements).toEqual([internalLabel]);
    expect(control.ariaDescribedByElements).toEqual([counter]);
    // An empty relationship that was never set is left alone.
    expect(control.ariaErrorMessageElements).toBeUndefined();
  });

  it("clears relationships when the field loses its parts", () => {
    const control = createControl(true);
    applyFieldAria(control, createField(fakeTarget("label"), [fakeTarget("helper")]));

    applyFieldAria(control, createField());

    expect(control.ariaLabelledByElements).toEqual([]);
    expect(control.ariaDescribedByElements).toEqual([]);
  });

  it("ignores a missing control", () => {
    expect(() => {
      applyFieldAria(undefined, createField(fakeTarget("label")));
    }).not.toThrow();
  });

  it("skips redundant relationship writes", () => {
    const control = createControl(true);
    const field = createField(fakeTarget("label"), [fakeTarget("helper")]);

    applyFieldAria(control, field);
    const labelledBy = control.ariaLabelledByElements;
    applyFieldAria(control, field);

    expect(control.ariaLabelledByElements).toBe(labelledBy);
  });

  it("updates relationships when helper or error hosts register", () => {
    const control = createControl(true);
    const helpers: HTMLElement[] = [];
    const errors: HTMLElement[] = [];
    const field = createField(undefined, helpers, errors);
    applyFieldAria(control, field);

    const helper = fakeTarget("helper");
    const error = fakeTarget("error");
    helpers.push(helper);
    errors.push(error);
    applyFieldAria(control, field);

    expect(control.ariaDescribedByElements).toEqual([helper]);
    expect(control.ariaErrorMessageElements).toEqual([error]);
  });
});
