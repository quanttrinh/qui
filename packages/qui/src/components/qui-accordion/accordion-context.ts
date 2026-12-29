import type { KeyedHostRegistry } from "../shared/helpers/keyed-host-registry";
import type { RovingFocusRegistry, TriggerRegistration } from "../shared/helpers/roving-focus";

import { createContext } from "../shared/context";

export interface AccordionItem {
  value: string;
  disabled?: boolean;
}

/** The accordion state and ids shared with descendant parts. */
export interface AccordionContext {
  isExpanded: (value: string) => boolean;
  isFocused: (value: string) => boolean;
  isDisabled: () => boolean;
  orientation: () => "horizontal" | "vertical";
  textDirection: () => "ltr" | "rtl" | undefined;
  toggle: (value: string) => void;
  focus: (value: string) => void;
  blur: () => void;
  move: (fromValue: string, delta: 1 | -1) => void;
  edge: (edge: "first" | "last") => void;
  /** Trigger buttons by item value, in document order. */
  triggers: RovingFocusRegistry<TriggerRegistration>;
  /** Content hosts by item value. */
  contents: KeyedHostRegistry<HTMLElement>;
  rootId: () => string;
  itemId: (value: string) => string;
  triggerId: (value: string) => string;
  contentId: (value: string) => string;
}

export interface AccordionItemContext extends AccordionContext {
  item: () => AccordionItem;
  /** Whether this item or its accordion is disabled. */
  isItemDisabled: () => boolean;
}

export const accordionContext = createContext<AccordionContext>();
export const accordionItemContext = createContext<AccordionItemContext>();
