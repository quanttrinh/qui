import type { HTMLStencilElement } from "@stencil/core/runtime";

function isStencilElement(element: Element): element is HTMLStencilElement {
  return "componentOnReady" in element;
}

/** Focuses the control inside `host`. Stencil hides elements until they load, and a hidden control cannot take focus. */
export async function focusElement(
  host: HTMLStencilElement,
  getControl: () => HTMLElement | undefined,
  options?: FocusOptions,
): Promise<void> {
  // An element outside the page never loads.
  if (!host.isConnected) {
    return;
  }
  const loading: Promise<unknown>[] = [];
  for (let element: Element | null = host; element !== null; element = element.parentElement) {
    if (isStencilElement(element)) {
      loading.push(element.componentOnReady());
    }
  }
  await Promise.all(loading);
  const control = getControl();
  // WebKit can still see the control as hidden until its style is read.
  control?.checkVisibility();
  control?.focus(options);
}

/** Whether `host` or its content has focus. `:focus-within` stops at an open popover, so ask the root. */
export function hasFocusInside(host: HTMLElement): boolean {
  const { activeElement } = host.getRootNode() as Document | ShadowRoot;
  return host.contains(activeElement);
}
