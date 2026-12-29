import type { AccordionController } from "./controller";

import { createContext } from "../shared/context";

/** One item's resolved state, shared with its trigger and content. */
export interface AccordionItemContext {
  readonly accordion: AccordionController;
  value: () => string;
  isExpanded: () => boolean;
  isDisabled: () => boolean;
}

export const accordionContext = createContext<AccordionController>();
export const accordionItemContext = createContext<AccordionItemContext>();
