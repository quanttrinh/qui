import { createContext } from "../shared/context";

export interface NavContext {
  readonly orientation: () => "horizontal" | "vertical";
}

export const navContext = createContext<NavContext>();
