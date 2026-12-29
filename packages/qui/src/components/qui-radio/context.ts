import type { RadioGroupController } from "./controller";

import { createContext } from "../shared/context";

/** Selection state and radio registry, shared with descendant radios. */
export const radioGroupContext = createContext<RadioGroupController>();
