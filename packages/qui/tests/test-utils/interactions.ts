import { expect } from "vitest";

import { isDeepActiveElement } from "./shadow";

export function pressKey(element: Element, key: string): void {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { bubbles: true, cancelable: true, composed: true, key }),
  );
}

export function pointerDown(element: Element): void {
  element.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerType: "mouse",
    }),
  );
}

export function typeInto(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Asserts that `element` is the deeply focused element across shadow roots. */
export function expectFocusedDeep(element: Element): void {
  expect(isDeepActiveElement(element)).toBe(true);
}
