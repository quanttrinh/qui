import type { FieldControlHandle } from "./control";

import { createContext } from "../../context";

/** The field parts a control references through ARIA. */
export type FieldPart = "label" | "helper-text" | "error-text";

/** The state a field shares with its descendants. */
export interface FieldState {
  readonly invalid: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly required: boolean;
}

/** Field state and part registration, shared with the control and text parts. */
export interface FieldApi {
  readonly state: FieldState;
  /** Mounted hosts of a part, in registration order. */
  parts: (part: FieldPart) => HTMLElement[];
  /** Registers a mounted part. Returns an unregister function. */
  registerPart: (part: FieldPart, host: HTMLElement) => () => void;
  /** Registers the control. Returns an unregister function. */
  registerControl: (control: FieldControlHandle) => () => void;
  /** Focuses the control, and clicks it when it activates from its label. */
  activateControl: () => void;
}

export const fieldContext = createContext<FieldApi>();

function add<TEntry>(entries: Set<TEntry>, entry: TEntry): () => void {
  entries.add(entry);
  return () => {
    entries.delete(entry);
  };
}

/** Creates the API a field provides. `onChange` runs when its parts change. */
export function createFieldApi(state: FieldState, onChange: () => void): FieldApi {
  const parts: Record<FieldPart, Set<HTMLElement>> = {
    label: new Set(),
    "helper-text": new Set(),
    "error-text": new Set(),
  };
  const controls = new Set<FieldControlHandle>();
  return {
    state,
    parts: (part) => [...parts[part]],
    registerPart: (part, host) => {
      const remove = add(parts[part], host);
      onChange();
      return () => {
        remove();
        onChange();
      };
    },
    registerControl: (control) => add(controls, control),
    activateControl: () => {
      const [control] = controls;
      control?.focus();
      control?.click?.();
    },
  };
}
