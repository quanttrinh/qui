import type { HTMLStencilElement } from "@stencil/core/runtime";

/** Focuses the control inside `host`, which has none until its first render. */
export async function focusElement(
  host: HTMLStencilElement,
  getControl: () => HTMLElement | undefined,
  options?: FocusOptions,
): Promise<void> {
  // An element outside the page never loads.
  if (host.isConnected) {
    await host.componentOnReady();
    getControl()?.focus(options);
  }
}

/** Whether `host` or its content has focus. `:focus-within` stops at an open popover, so ask the root. */
export function hasFocusInside(host: HTMLElement): boolean {
  const { activeElement } = host.getRootNode() as Document | ShadowRoot;
  return host.contains(activeElement);
}
