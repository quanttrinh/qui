import type { ToggleGroupController } from "./controller";

import { createContext } from "../shared/context";

/** Pressed state and toggle registry, shared with descendant toggles. */
export const toggleGroupContext = createContext<ToggleGroupController>();
