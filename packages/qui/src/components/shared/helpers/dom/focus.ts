/** Waits a microtask, so a pending render can attach the element first. */
export async function focusElement(
  element: HTMLElement | undefined,
  options?: FocusOptions,
): Promise<void> {
  await Promise.resolve();
  if (!element || !element.isConnected) {
    return;
  }
  element.focus(options);
}

/** Whether `host` or its content has focus. `:focus-within` stops at an open popover, so ask the root. */
export function hasFocusInside(host: HTMLElement): boolean {
  const { activeElement } = host.getRootNode() as Document | ShadowRoot;
  return host.contains(activeElement);
}
