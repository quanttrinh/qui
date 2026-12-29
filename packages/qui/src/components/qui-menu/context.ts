import type { RovingFocusRegistry } from "../shared/helpers/roving-focus";

import { createContext } from "../shared/context";

export interface MenuContext {
  readonly items: RovingFocusRegistry;
  readonly close: () => void;
}

export const menuContext = createContext<MenuContext>();
