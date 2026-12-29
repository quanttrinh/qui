import type { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import type { RovingFocusRegistry, TriggerRegistration } from "../shared/helpers/roving-focus";

import { createContext } from "../shared/context";

export type TabsVariant = "primary" | "secondary";
type TabsOrientation = "horizontal" | "vertical";

/** The tab state and commands shared with descendant tab parts. */
export interface TabsContext {
  value: () => string | undefined;
  focusedValue: () => string | undefined;
  hasFocus: () => boolean;
  isSelected: (value: string) => boolean;
  isFocused: (value: string) => boolean;
  select: (value: string) => void;
  focus: (value: string) => void;
  blur: () => void;
  move: (delta: 1 | -1) => void;
  edge: (edge: "first" | "last") => void;
  /** Registers the tab list host. Returns an unregister function. */
  registerList: (host: HTMLElement) => () => void;
  /** The registered list host. */
  getList: () => HTMLElement | undefined;
  /** Trigger buttons by tab value, in document order. */
  triggers: RovingFocusRegistry<TriggerRegistration>;
  /** Panel hosts by tab value. */
  panels: KeyedHostRegistry<HTMLElement>;
  variant: () => TabsVariant;
  orientation: () => TabsOrientation;
  textDirection: () => "ltr" | "rtl";
  rootId: () => string;
  listId: () => string;
  triggerId: (value: string) => string;
  panelId: (value: string) => string;
}

export const tabsContext = createContext<TabsContext>();
