import { describe, expect, it } from "vitest";

import { createReflectionElement, fakeTarget } from "../../../../../tests/test-utils/fake-aria";
import {
  setAriaControls,
  setAriaDescribedBy,
  setAriaErrorMessage,
  setAriaLabelledBy,
} from "./aria";

const listCases = [
  { property: "ariaLabelledByElements", set: setAriaLabelledBy },
  { property: "ariaDescribedByElements", set: setAriaDescribedBy },
  { property: "ariaErrorMessageElements", set: setAriaErrorMessage },
  { property: "ariaControlsElements", set: setAriaControls },
] as const;

describe("ARIA element reflection helpers", () => {
  for (const { property, set } of listCases) {
    it(`assigns and clears ${property}`, () => {
      const element = createReflectionElement(true, [property]);
      const label = fakeTarget("label");

      set(element, [label]);
      expect(element[property]).toEqual([label]);

      set(element, []);
      expect(element[property]).toEqual([]);
    });

    it(`keeps ${property} when the targets are unchanged`, () => {
      const element = createReflectionElement(true, [property]);
      const label = fakeTarget("label");
      set(element, [label]);
      const applied = element[property];

      set(element, [label]);

      expect(element[property]).toBe(applied);
    });

    it(`skips ${property} without element reflection`, () => {
      const element = createReflectionElement(false, [property]);

      set(element, [fakeTarget("label")]);

      expect(element[property]).toBeUndefined();
    });
  }
});
