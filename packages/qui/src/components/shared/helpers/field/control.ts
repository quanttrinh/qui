/** A focusable control registered with a field. */
export interface FieldControlHandle {
  focus: (options?: FocusOptions) => void;
  /** Activates the control when its label is clicked, e.g. for checkboxes. */
  click?: () => void;
}

/** Creates a handle that looks its element up on every call, so it survives renders. */
export function createFieldControl(
  getElement: () => HTMLElement | undefined,
  { activateOnLabel = false }: { activateOnLabel?: boolean } = {},
): FieldControlHandle {
  return {
    focus: (options) => {
      getElement()?.focus(options);
    },
    click: activateOnLabel
      ? () => {
          getElement()?.click();
        }
      : undefined,
  };
}
