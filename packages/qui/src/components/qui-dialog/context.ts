import type { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";

import { createContext } from "../shared/context";

export type DialogRole = "dialog" | "alertdialog";

/** The values of the native `closedby` attribute. */
export type DialogClosedBy = "any" | "closerequest" | "none";

export interface DialogContext {
  /** Mounted title and description hosts, for the dialog's accessible name. */
  readonly parts: KeyedHostRegistry<HTMLElement>;
  readonly isOpen: () => boolean;
  /** Asks to open or close; only emits while the `open` prop is set. */
  readonly request: (open: boolean) => void;
}

export const dialogContext = createContext<DialogContext>();
