/**
 * Runtime-safe element checks.
 *
 * Stencil's hydrate DOM exposes `HTMLElement` but not the concrete element
 * constructors such as `HTMLDivElement`. Checking `tagName` keeps the same
 * narrowing in browsers and server rendering without relying on those globals.
 */

export function isElement(value: unknown): value is Element {
  return value instanceof Element;
}

export function isHTMLElement(value: unknown): value is HTMLElement {
  return value instanceof HTMLElement;
}

export function isHTMLFormElement(value: unknown): value is HTMLFormElement {
  return isHTMLElement(value) && value.tagName === "FORM";
}

export function isHTMLInputElement(value: unknown): value is HTMLInputElement {
  return isHTMLElement(value) && value.tagName === "INPUT";
}

export function isHTMLSlotElement(value: unknown): value is HTMLSlotElement {
  return isHTMLElement(value) && value.tagName === "SLOT";
}

export function isHTMLTextAreaElement(value: unknown): value is HTMLTextAreaElement {
  return isHTMLElement(value) && value.tagName === "TEXTAREA";
}
