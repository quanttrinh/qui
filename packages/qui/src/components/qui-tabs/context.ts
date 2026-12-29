import type { TabsController } from "./controller";

import { createContext } from "../shared/context";

/** Selection state and part registries, shared with descendant tab parts. */
export const tabsContext = createContext<TabsController>();
